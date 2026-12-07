from app.services.generation_jobs import run_generation_job
from app.worker.celery_app import celery_app


@celery_app.task(name="generation.run_generation_job")
def run_generation_job_task(job_id: int) -> None:
    run_generation_job(job_id, worker_id="celery-worker")


@celery_app.task(bind=True, name="agent.run_registered_workflow", max_retries=2)
def run_registered_agent_workflow_task(
    self,
    run_id: int,
    resume_payload: dict | None = None,
) -> None:
    # 当获取run_id之后如何执行AgentRun?
    # 1.拼接lease_owner
    lease_owner = f"celery:{self.request.id}"
    run_registered_agent_workflow(run_id, resume_payload, lease_owner=lease_owner)
