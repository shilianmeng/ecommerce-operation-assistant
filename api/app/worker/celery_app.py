from celery import Celery

from app.core.config import get_settings


settings = get_settings()

celery_app = Celery(
    "ecommerce_operation",
    broker=settings.redis_url,
    backend=settings.redis_url,
    include=["app.worker.tasks"],
)

celery_app.conf.update(
    task_default_queue=settings.celery_task_default_queue,  # 设置celery的默认队列  "generation"
    task_routes={
        "generation.run_generation_job": {"queue":settings.celery_task_default_queue},
        "maintenance.*":{"queue":settings.celery_maintenance_queue},
        "agent.run_product_operation":{"queue":settings.celery_agent_queue},
        "agent.run_registered_workflow":{"queue":settings.celery_agent_workflow_queue}
    },
    task_track_started=True,
    task_acks_late=True,
    task_reject_on_worker_lost=True,
    worker_prefetch_multiplier=1,
    task_annotations={
        "agent.run_product_operation": {"soft_time_limit": 1700, "time_limit": 1800},
        "agent.run_registered_workflow": {"soft_time_limit": 1700, "time_limit": 1800},
    },
    beat_schedule={
        "dispatch-agent-outbox": {
            "task": "maintenance.dispatch_outbox",
            "schedule": 5.0,
            "options": {"queue": settings.celery_maintenance_queue},
        },
        "maintain-agent-runtime": {
            "task": "maintenance.agent_runtime",
            "schedule": 30.0,
            "options": {"queue": settings.celery_maintenance_queue},
        },
    },
)

# uv run celery -A app.worker.celery_app:celery_app worker --loglevel=info --pool=solo -Q generation

# uv run celery -A app.worker.celery_app:celery_app worker --loglevel=info --pool=solo -Q generation,maintenance,agent,agent.workflow