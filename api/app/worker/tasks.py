from app.services.agent_maintenance import maintain_agent_runtime
from app.services.generation_jobs import run_generation_job
from app.services.agent_runs import mark_agent_run_task_error, run_agent_workflow
from app.services.agent_workflows import mark_registered_workflow_error, run_registered_agent_workflow
# from app.services.agent_maintenance import maintain_agent_runtime
from app.services.outbox import dispatch_pending_outbox_events
from app.worker.celery_app import celery_app


@celery_app.task(name="generation.run_generation_job")
def run_generation_job_task(job_id: int) -> None:
    run_generation_job(job_id, worker_id="celery-worker")


@celery_app.task(name="maintenance.dispatch_outbox")
def dispatch_outbox_events_task() -> int:
    # 发件箱投递： 扫描发件箱，投递可投递的消息（状态为pending的发件箱payload中的run_id）
    # 触发时机：
    # 1.任务创建完成之后
    # 2.每隔5s进行调度
    return dispatch_pending_outbox_events(limit=20)


@celery_app.task(name="maintenance.agent_runtime")
def maintain_agent_runtime_task() -> dict[str, int]:
    # 业务数据巡检：防止AgentRun任务卡死
    # 1.Agent任务处理worker，成功认领了AgentRun（status=running），但是在执行的过程中出现了异常导致终止，AgentRun就卡死了
    # 2.如果在任务执行过程中，需要用户进行审批，系统会生成审批消息AgentApproval（status=pending）,用户未审批导致审批消息过期
    # 3.用户针对商品、店铺可以添加长期记忆数据，记忆数据AgentMemory会过期
    return maintain_agent_runtime()


@celery_app.task(bind=True, name="agent.run_product_operation",max_retries=2)
def run_agent_workflow_task(self,run_id: int,resume_payload: dict | None = None) -> None:
    # 处理直投任务：执行基础图
    lease_owner = f"celery:{self.request.id}"
    try:
        run_agent_workflow(run_id, resume_payload, lease_owner=lease_owner)
    except Exception as exc:
        will_retry = self.request.retries < self.max_retries
        should_retry = mark_agent_run_task_error(
            run_id,
            exc,
            will_retry=will_retry,
            is_resume=resume_payload is not None,
            lease_owner=lease_owner,
        )
        if should_retry:
            raise self.retry(exc=exc, countdown=2 ** (self.request.retries + 1))
        raise


@celery_app.task(bind=True, name="agent.run_registered_workflow")
def run_registered_agent_workflow_task(self,run_id: int,resume_payload: dict | None = None) -> None:
    # 处理注册的Agent任务（发件箱投递的任务）
    lease_owner = f"celery:{self.request.id}"
    try:
        run_registered_agent_workflow(run_id,resume_payload,lease_owner=lease_owner)
    except Exception as exc:
        will_retry = self.request.retries < self.max_retries
        should_retry = mark_registered_workflow_error(
            run_id,
            exc,
            will_retry=will_retry,
            lease_owner=lease_owner,
        )
        if should_retry:
            raise self.retry(exc=exc, countdown=2 ** (self.request.retries + 1))
        raise
