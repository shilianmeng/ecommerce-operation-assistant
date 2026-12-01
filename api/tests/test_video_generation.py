from sqlalchemy import select

from app.db.session import SessionLocal
from app.models import CreativePlan
from app.services.video_generation import generate_video_asset


def test_generate_video_asset():
    with SessionLocal() as db:
        creative_plan = db.scalars(
            select(CreativePlan).where(CreativePlan.id == 5)
        ).first()

        result = generate_video_asset(creative_plan)

        assert  result is not None