"""失败自动重试的单元测试与联调测试。

单元测试覆盖 _mark_failed_or_retry 的重试决策：未达上限时安排退避重试、
达到上限时置为失败、退避时间封顶；不依赖数据库与外部供应商。
联调测试用 monkeypatch 让生成步骤抛错，跑完整 run_generation_job 三次，
验证「失败 → 重试 → 重试 → 最终失败」的完整链路。
"""

from datetime import UTC, datetime, timedelta

from app.db.session import SessionLocal
from app.models import GenerationJob, GenerationJobKind, GenerationJobStatus
from app.services import generation_jobs as gj
from app.services.generation_jobs import _mark_failed_or_retry, enqueue_generation_job, run_generation_job


def _make_job(attempts: int, max_attempts: int = 3) -> GenerationJob:
    return GenerationJob(
        product_id=1,
        creative_plan_id=1,
        kind=GenerationJobKind.MAIN_IMAGE_ASSET,
        status=GenerationJobStatus.RUNNING,
        attempts=attempts,
        max_attempts=max_attempts,
    )


def test_auto_retry_schedules_when_under_max_attempts():
    job = _make_job(attempts=1)
    _mark_failed_or_retry(job, RuntimeError("供应商超时"))

    assert job.status == GenerationJobStatus.PENDING
    assert job.error == "供应商超时"
    assert job.next_run_at is not None
    # 第一次失败退避 2 分钟（attempts=1 -> min(2,10)=2）
    delta = job.next_run_at - datetime.now(UTC)
    assert timedelta(minutes=1, seconds=58) <= delta <= timedelta(minutes=2, seconds=1)
    assert job.events[-1].event_type == "retry_scheduled"


def test_auto_retry_marks_failed_when_attempts_exhausted():
    job = _make_job(attempts=3)
    _mark_failed_or_retry(job, RuntimeError("连续失败"))

    assert job.status == GenerationJobStatus.FAILED
    assert job.next_run_at is None
    assert job.error == "连续失败"
    assert job.events[-1].event_type == "failed"


def test_auto_retry_backoff_caps_at_ten_minutes():
    job = _make_job(attempts=9, max_attempts=20)
    _mark_failed_or_retry(job, RuntimeError("反复失败"))

    assert job.status == GenerationJobStatus.PENDING
    delta = job.next_run_at - datetime.now(UTC)
    # attempts=9 -> min(18,10)=10 分钟
    assert timedelta(minutes=9, seconds=58) <= delta <= timedelta(minutes=10, seconds=1)


def _fail_after_max_attempts(monkeypatch):
    """让生成步骤抛错，用于模拟供应商超时/失败。"""

    def boom(db, job, creative_plan):
        raise RuntimeError("供应商超时模拟")

    monkeypatch.setattr(gj, "_generate_asset", boom)


def test_run_generation_job_retries_then_fails_after_max_attempts(monkeypatch):
    """完整链路：失败 → 退避重试 → 再失败 → 达到上限置为 FAILED。"""
    _fail_after_max_attempts(monkeypatch)

    with SessionLocal() as db:
        job = enqueue_generation_job(db, 1, 2, GenerationJobKind.MAIN_IMAGE_ASSET)
        db.commit()
        job_id = job.id

    try:
        # 第一次：attempts 0→1，失败后 1 < 3，安排重试
        run_generation_job(job_id, "test-retry-1")
        with SessionLocal() as db:
            job = db.get(GenerationJob, job_id)
            assert job.status == GenerationJobStatus.PENDING
            assert job.attempts == 1
            assert job.error == "供应商超时模拟"
            assert job.next_run_at is not None
            # 手动把退避时间拨回过去，模拟到期
            job.next_run_at = datetime.now(UTC) - timedelta(seconds=1)
            db.commit()

        # 第二次：attempts 1→2，失败后 2 < 3，继续重试
        run_generation_job(job_id, "test-retry-2")
        with SessionLocal() as db:
            job = db.get(GenerationJob, job_id)
            assert job.status == GenerationJobStatus.PENDING
            assert job.attempts == 2
            job.next_run_at = datetime.now(UTC) - timedelta(seconds=1)
            db.commit()

        # 第三次：attempts 2→3，失败后 3 不小于 3，置为失败
        run_generation_job(job_id, "test-retry-3")
        with SessionLocal() as db:
            job = db.get(GenerationJob, job_id)
            assert job.status == GenerationJobStatus.FAILED
            assert job.attempts == 3
            assert job.next_run_at is None
            event_types = [e.event_type for e in job.events]
            assert event_types.count("retry_scheduled") == 2
            assert event_types[-1] == "failed"
    finally:
        with SessionLocal() as db:
            job = db.get(GenerationJob, job_id)
            if job is not None:
                db.delete(job)
                db.commit()
