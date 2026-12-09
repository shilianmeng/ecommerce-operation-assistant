from datetime import UTC, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.db.session import SessionLocal
from app.models import CreativePlan, GenerationJob, GenerationJobEvent, GenerationJobKind, GenerationJobStatus
from app.services.generated_assets import create_generated_asset
from app.services.image_generation import generate_main_image_asset
from app.services.image_generation_qwen import generate_main_image_asset_by_qwen
from app.services.video_generation import generate_video_asset


# 默认最大尝试次数，包含第一次执行
DEFAULT_MAX_ATTEMPTS = 3
# 默认运行超时阈值，超过后由调度器回收
DEFAULT_RUNNING_TIMEOUT_MINUTES = 30


def _due_now() -> datetime:
    """返回去掉微秒的当前时间，作为“立即执行”的 next_run_at。

    MySQL DATETIME 默认只存到秒，写入时会把微秒四舍五入；
    若进位到下一秒，紧接着的执行会认为任务“还没到期”而直接返回，任务就一直卡在排队。
    """
    return datetime.now(UTC).replace(microsecond=0)

def enqueue_generation_job(
    db: Session,
    product_id: int,
    creative_plan_id: int,
    kind: GenerationJobKind,
    max_attempts: int = DEFAULT_MAX_ATTEMPTS,
) -> GenerationJob:
    """创建生成任务记录，并写入第一条 queued 事件。"""
    job = GenerationJob(
        product_id=product_id,
        creative_plan_id=creative_plan_id,
        kind=kind,
        status=GenerationJobStatus.PENDING,
        result={},
        attempts=0,
        max_attempts=max_attempts,
        next_run_at=_due_now(),
    )
    db.add(job)
    # 任务创建完成之后，生成一条任务事件记录
    record_generation_job_event(
        job,
        "queued",
        message="生成任务已入队。",
        payload={"kind": kind.value, "max_attempts": max_attempts},
    )
    return job

def record_generation_job_event(
    job: GenerationJob,
    event_type: str,
    *,
    message: str | None = None,
    payload: dict | None = None,
    worker_id: str | None = None,
) -> GenerationJobEvent:
    """写入一条任务事件，记录当时的状态、说明与结构化细节。"""
    # 事件只保存安全摘要：不写入供应商密钥，也不保存完整的外部响应。
    event = GenerationJobEvent(
        event_type=event_type,
        status=job.status,
        message=message,
        payload=payload or {},
        worker_id=worker_id,
    )
    job.events.append(event)
    return event


def dispatch_generation_job(job_id: int, background_tasks: object | None = None) -> None:
    """按配置选择执行方式：投递到 Celery 队列，或交给后台任务。"""
    settings = get_settings()
    if settings.task_queue_backend == "celery":
        # 耗时生成交给独立 Worker，避免阻塞 Web 进程。
        from app.worker.tasks import run_generation_job_task
        # 延迟执行任务
        run_generation_job_task.delay(job_id)
        return
    if background_tasks is not None and hasattr(background_tasks, "add_task"):
        # 本地与轻量部署使用后台任务，保持部署简单。
        background_tasks.add_task(run_generation_job, job_id)
        return
    # 同步调用任务执行兜底
    run_generation_job(job_id)


def run_generation_job(job_id: int, worker_id: str = "fastapi-background") -> None:
    with SessionLocal() as db:
        # 1.根据job_id查询这个任务 GenerationJob(status=pending)
        job = db.get(GenerationJob, job_id, with_for_update=True)
        if job is None or job.status != GenerationJobStatus.PENDING:
            return

        # 2.获取任务的开始执行时间，如果时间未到则返回
        due_at = job.next_run_at
        if due_at is not None and due_at.tzinfo is None:
            due_at = due_at.replace(tzinfo=UTC)
        if due_at is not None and due_at > datetime.now(UTC):
            return

        # 3.标记任务为 running
        _mark_running(job, worker_id)
        db.commit()

        # 4.处理生成任务
        try:
            creative_plan:CreativePlan = db.scalars(
                select(CreativePlan).where(CreativePlan.id == job.creative_plan_id)
            ).first()
            if creative_plan is None:
                raise RuntimeError("Creative plan not found.")

            # 执行生成并保存素材
            asset = _generate_asset(db, job, creative_plan)
            # 修改任务状态为成功
            job.result = asset
            job.status = GenerationJobStatus.SUCCEEDED
            job.error = None
            job.next_run_at = None
            record_generation_job_event(
                job,
                "succeeded",
                message="生成任务执行成功。",
                payload={"result_url": asset.get("url"), "attempts": job.attempts},
                worker_id=worker_id,
            )
        except Exception as exc:
            _mark_failed_or_retry(job, exc)
        finally:
            job.locked_at = None
            job.locked_by = None
            job.finished_at = datetime.now(UTC)
            db.commit()

def _mark_failed_or_retry(job: GenerationJob, exc: Exception) -> None:
    """记录失败原因，未达上限时安排重试，达到上限时置为失败。"""
    job.error = str(exc)[:2000]
    if job.attempts < job.max_attempts:
        # 供应商偶发超时较常见，采用短退避重试，最长退避 10 分钟。
        job.status = GenerationJobStatus.PENDING
        job.next_run_at = datetime.now(UTC) + timedelta(minutes=min(job.attempts * 2, 10))
        record_generation_job_event(
            job,
            "retry_scheduled",
            message=job.error,
            payload={"attempts": job.attempts, "next_run_at": job.next_run_at.isoformat()},
        )
        return
    job.status = GenerationJobStatus.FAILED
    job.next_run_at = None
    record_generation_job_event(
        job,
        "failed",
        message=job.error,
        payload={"attempts": job.attempts},
    )


def _generate_asset(db: Session, job: GenerationJob, creative_plan: CreativePlan) -> dict:
    """按任务种类调用对应的媒体服务，并把结果写入方案内容与素材记录。"""
    if job.kind == GenerationJobKind.MAIN_IMAGE_ASSET:
        if get_settings().image_provider == "jimeng":
            asset = generate_main_image_asset(creative_plan)
        if get_settings().image_provider == "qwen":
            asset = generate_main_image_asset_by_qwen(creative_plan)
        _append_generated_asset(creative_plan, "generated_images", asset)
        create_generated_asset(db, creative_plan, "image", asset, job.id)
        return asset
    if job.kind == GenerationJobKind.VIDEO_ASSET:
        asset = generate_video_asset(creative_plan)
        _append_generated_asset(creative_plan, "generated_videos", asset)
        create_generated_asset(db, creative_plan, "video", asset, job.id)
        return asset
    raise RuntimeError(f"Unsupported generation job kind: {job.kind}")

def _append_generated_asset(creative_plan: CreativePlan, key: str, asset: dict) -> None:
    """把素材字典追加到方案内容的指定列表中，最新结果排在最前面。"""
    content = dict(creative_plan.content or {})
    existing = content.get(key, [])
    if not isinstance(existing, list):
        existing = []
    content[key] = [asset, *existing]
    creative_plan.content = content


def _mark_running(job: GenerationJob, worker_id: str) -> None:
    """把任务切换到 running，记录本次尝试与执行者。"""
    job.status = GenerationJobStatus.RUNNING
    job.attempts += 1
    job.started_at = datetime.now(UTC)
    job.finished_at = None
    job.locked_at = job.started_at
    job.locked_by = worker_id
    record_generation_job_event(
        job,
        "started",
        message="worker 已开始执行生成任务。",
        payload={"attempts": job.attempts},
        worker_id=worker_id,
    )

def retry_generation_job_record(job: GenerationJob) -> None:
    """清理上一次执行的痕迹，让同一个任务 ID 重新回到待执行状态。"""
    # 保留任务 ID 与历史事件，页面与审计都能串起完整的生命周期。
    job.status = GenerationJobStatus.PENDING
    job.result = {}
    job.error = None
    job.locked_at = None
    job.locked_by = None
    job.started_at = None
    job.finished_at = None
    job.next_run_at = _due_now()
    record_generation_job_event(
        job,
        "retry_requested",
        message="用户请求重试生成任务。",
        payload={"next_run_at": job.next_run_at.isoformat()},
    )


def cancel_generation_job_record(job: GenerationJob, *, reason: str | None = None) -> bool:
    """取消尚未结束的任务，返回是否取消成功。"""
    if job.status not in {GenerationJobStatus.PENDING, GenerationJobStatus.RUNNING}:
        return False
    job.status = GenerationJobStatus.CANCELLED
    job.error = reason or "任务已取消。"
    job.locked_at = None
    job.locked_by = None
    job.next_run_at = None
    job.finished_at = datetime.now(UTC)
    record_generation_job_event(
        job,
        "cancelled",
        message=job.error,
        payload={"reason": reason or "user_cancelled"},
    )
    return True