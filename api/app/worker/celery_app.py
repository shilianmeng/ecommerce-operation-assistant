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
        "generation.*": {"queue": settings.celery_task_default_queue},  # "generation"
    },
    task_track_started=True,
    task_acks_late=True,
    task_reject_on_worker_lost=True,
    worker_prefetch_multiplier=1,
)

# uv run celery -A app.worker.celery_app:celery_app worker --loglevel=info --pool=solo -Q generation