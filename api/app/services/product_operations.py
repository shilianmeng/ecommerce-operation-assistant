from decimal import Decimal

from app.models import Product


def product_operations(product: Product) -> dict:
    """商品池只返回运营摘要；列表查询预加载关联，避免逐商品查询。"""
    inventory = [sku.inventory_item for sku in product.skus if sku.inventory_item is not None]
    available = [item.quantity - item.locked_quantity for item in inventory]
    records = product.performance_records
    latest = max(((r.period_end, r.period_start) for r in records), default=None)
    group = [r for r in records if (r.period_end, r.period_start) == latest]
    roi = None
    if group and all(r.spend is not None and r.revenue is not None for r in group):
        spend = sum((r.spend for r in group), Decimal(0))
        if spend > 0:
            roi = sum((r.revenue for r in group), Decimal(0)) / spend
    elif len(group) == 1:
        roi = group[0].roi

    if product.store_id is None or not product.selling_points or product.price is None:
        stage = "待补资料"
    elif any(e.status == "active" for e in product.ad_experiments):
        stage = "投放中"
    elif records:
        stage = "复盘优化"
    elif product.ad_experiments:
        stage = "投放准备"
    else:
        stage = "素材准备"

    return {
        "stage": stage,
        "sku_count": len(product.skus),
        "inventory_count": len(inventory),
        "available_quantity": sum(available) if inventory else None,
        "low_stock_count": sum(q <= item.warning_threshold for q, item in zip(available, inventory)),
        "out_of_stock_count": sum(q <= 0 for q in available),
        "latest_period_start": latest[1] if latest else None,
        "latest_period_end": latest[0] if latest else None,
        "latest_roi": roi,
        "latest_is_demo": any("演示数据" in (r.notes or "") for r in group),
    }
