from sqlalchemy import select
from sqlalchemy.orm import  selectinload


from app.db.session import SessionLocal
from app.models import Product
from app.services.diagnosis import generate_product_diagnosis


def test_generate_product_diagnosis():
    with SessionLocal() as db:
        statement = (
            select(Product)
            .where(Product.id == 1)
            .options(selectinload(Product.competitors))
        )
        product = db.scalars(statement).first()

        result = generate_product_diagnosis(product)
        print(result.get("positioning"))
        assert result.get("positioning") is not None