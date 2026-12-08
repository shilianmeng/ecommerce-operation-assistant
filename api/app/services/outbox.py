from datetime import UTC, datetime, timedelta

from sqlalchemy import or_, select

from app.db.session import SessionLocal
from app.core.config import get_settings
from app.models import OutboxEvent, OutboxEventStatus



# 催投
def kick_outbox_dispatcher():
    from app.worker.tasks import dispatch_outbox_events_task
    dispatch_outbox_events_task.apply_async(
        queue=get_settings().celery_maintenance_queue
    )


# 发件箱投递的逻辑实现
def dispatch_pending_outbox_events(*, limit: int = 50) -> int:
    # 1.查询所有状态为pending的发件箱事件
    now = datetime.now(UTC)
    with SessionLocal() as db:
        outbox_events = list(
            db.scalars(
                select(OutboxEvent)
                .where(
                    OutboxEvent.status == OutboxEventStatus.PENDING,
                    or_(OutboxEvent.available_at.is_(None), OutboxEvent.available_at <= now),
                )
                .order_by(OutboxEvent.id.asc())
                .limit(limit)
                .with_for_update(skip_locked=True)
            ).all()
        )
        # 2.进行投递
        published = 0
        for event in outbox_events:
            try:
                if event.event_type != "workflow.run.requested":
                    raise RuntimeError(f"Unsupported outbox event type: {event.event_type}")
                from app.worker.tasks import run_registered_agent_workflow_task
                # 投递AgentRun
                run_registered_agent_workflow_task.apply_async(
                    args=[event.payload["run_id"], event.payload.get("resume_payload")],
                    queue=get_settings().celery_agent_workflow_queue,
                )
            except Exception as exc:
                event.attempts += 1
                event.error = str(exc)[:2000]
                if event.attempts >= 10:
                    event.status = OutboxEventStatus.FAILED
                else:
                    event.available_at = now + timedelta(seconds=min(2 ** event.attempts, 300))
            else:
                # 3.投递成功之后，修改发件箱事件状态为published
                event.attempts += 1
                event.status = OutboxEventStatus.PUBLISHED
                event.published_at = now
                event.error = None
                published += 1
        db.commit()
        return published
