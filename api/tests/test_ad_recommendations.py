from sqlalchemy import select
from sqlalchemy.orm import  selectinload

from app.db.session import SessionLocal
from app.models import Product
from app.services.ad_recommendations import generate_ad_recommendation


def test_generate_ad_recommendation():
    with SessionLocal() as db:
        product = db.scalars(
            select(Product)
            .where(Product.id == 2)
            .options(
                selectinload(Product.creative_plans),
                selectinload(Product.performance_records),
                selectinload(Product.diagnoses),
            )
        ).first()
        result = generate_ad_recommendation(product)
        assert result is not None
