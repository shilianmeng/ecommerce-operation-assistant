from app.db.session import SessionLocal
from app.models import GenerationJobKind
from app.services.generation_jobs import enqueue_generation_job, run_generation_job
from app.worker.tasks import run_generation_job_task


def test_enqueue_generation_job():
    with SessionLocal() as db:
        job = enqueue_generation_job(db,1,2, GenerationJobKind.MAIN_IMAGE_ASSET)
        db.commit()
        assert job is not None


def test_run_generation_job():
    try:
        run_generation_job(1,"test_run_generation_job")
        assert 1==1
    except Exception as e:
        assert  1==2


def test_dispatch_celery():
    run_generation_job_task.delay(2)
    print("1")
    assert 1==1