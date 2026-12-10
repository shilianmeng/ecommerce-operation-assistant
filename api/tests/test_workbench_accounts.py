from datetime import date
from decimal import Decimal

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.api.routes import auth, products, users
from app.db.session import get_db
from app.models import AdExperiment, Base, InventoryItem, PerformanceRecord, Product, ProductSku, User, UserRole
from app.services.auth import create_access_token
from app.services.product_operations import product_operations
from app.services.users import hash_password
from app.services.workspaces import ensure_default_workspace, ensure_workspace_membership


@pytest.fixture
def accounts():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    sessions = sessionmaker(bind=engine)
    app = FastAPI()
    for router in (auth.router, users.router, products.router):
        app.include_router(router, prefix="/api/v1")

    def database():
        with sessions() as db:
            yield db

    app.dependency_overrides[get_db] = database
    headers = {}
    with sessions() as db:
        workspace = ensure_default_workspace(db)
        for role in (UserRole.OWNER, UserRole.OPERATOR, UserRole.VIEWER):
            user = User(email=f"{role}@test.invalid", display_name=f"测试-{role}", role=role,
                        status="active", password_hash=hash_password("test-password"))
            db.add(user)
            db.flush()
            ensure_workspace_membership(db, workspace=workspace, user=user, role=role)
            headers[role] = {"Authorization": f"Bearer {create_access_token(user)}"}
        db.commit()
    with TestClient(app) as client:
        yield client, headers
    engine.dispose()


@pytest.mark.parametrize("password", [None, "", "short"])
def test_create_requires_password(accounts, password):
    client, headers = accounts
    payload = {"email": "new@test.invalid", "display_name": "测试-新账号"}
    if password is not None:
        payload["password"] = password
    assert client.post("/api/v1/users", headers=headers["owner"], json=payload).status_code == 422


def test_password_reset_permissions_and_disabled_session(accounts):
    client, headers = accounts
    created = client.post("/api/v1/users", headers=headers["owner"], json={
        "email": "new@test.invalid", "display_name": "测试-新账号", "password": "original-password",
    })
    assert created.status_code == 201
    uid = created.json()["id"]
    token = client.post("/api/v1/auth/login", json={"email": "new@test.invalid", "password": "original-password"}).json()["access_token"]
    for role in ("operator", "viewer"):
        assert client.patch(f"/api/v1/users/{uid}", headers=headers[role], json={"password": "reset-password"}).status_code == 403
    assert client.patch(f"/api/v1/users/{uid}", headers=headers["owner"], json={"password": "reset-password"}).status_code == 200
    assert client.post("/api/v1/auth/login", json={"email": "new@test.invalid", "password": "original-password"}).status_code == 401
    assert client.post("/api/v1/auth/login", json={"email": "new@test.invalid", "password": "reset-password"}).status_code == 200
    assert client.patch(f"/api/v1/users/{uid}", headers=headers["owner"], json={"status": "disabled"}).status_code == 200
    blocked = client.get("/api/v1/products", headers={"Authorization": f"Bearer {token}"})
    assert blocked.status_code == 403 and blocked.json()["detail"] == "User is disabled"
    owner = client.get("/api/v1/auth/me", headers=headers["owner"]).json()
    assert client.patch(f'/api/v1/users/{owner["id"]}', headers=headers["owner"], json={"status": "disabled"}).status_code == 400


def test_latest_period_roi_stock_and_demo_marking():
    product = Product(name="测试-摘要", store_id=1, external_product_id="TEST-1", price=Decimal(20), selling_points=["测试卖点"],
                      skus=[], performance_records=[], ad_experiments=[])
    empty = product_operations(product)
    assert empty["available_quantity"] is None and empty["latest_roi"] is None
    product.skus = [ProductSku(inventory_item=InventoryItem(quantity=8, locked_quantity=8, warning_threshold=2)), ProductSku()]
    product.performance_records = [
        PerformanceRecord(period_start=date(2026, 12, 1), period_end=date(2026, 12, 2), spend=Decimal(10), revenue=Decimal(20)),
        PerformanceRecord(period_start=date(2026, 12, 1), period_end=date(2026, 12, 2), spend=Decimal(30), revenue=Decimal(90), notes="测试-演示数据，非真实经营数据"),
    ]
    summary = product_operations(product)
    assert summary["latest_roi"] == Decimal("2.75")
    assert summary["latest_is_demo"] and summary["stage"] == "复盘优化"
    assert summary["available_quantity"] == 0 and summary["out_of_stock_count"] == 1
    assert summary["inventory_count"] == 1 and summary["sku_count"] == 2
    product.performance_records.append(PerformanceRecord(period_start=date(2026, 12, 3), period_end=date(2026, 12, 4)))
    assert product_operations(product)["latest_roi"] is None
    assert not product_operations(product)["latest_is_demo"]
    product.ad_experiments = [AdExperiment(status="active")]
    assert product_operations(product)["stage"] == "投放中"
    last = product.performance_records[-1]
    last.spend, last.revenue, last.roi = Decimal(0), Decimal(0), Decimal(9)
    assert product_operations(product)["latest_roi"] is None


def test_product_list_summary_remains_workspace_scoped(accounts):
    client, headers = accounts
    created = client.post("/api/v1/products", headers=headers["owner"], json={"name": "测试-商品池"})
    assert created.status_code == 201
    listed = client.get("/api/v1/products", headers=headers["viewer"])
    assert listed.status_code == 200
    assert listed.json()[0]["operations"]["stage"] == "待补资料"
    assert listed.json()[0]["operations"]["latest_roi"] is None
    forbidden = client.get("/api/v1/products", headers={**headers["viewer"], "X-Workspace-ID": "99999"})
    assert forbidden.status_code == 403
