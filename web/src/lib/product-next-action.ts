import type { Product } from "@/types";

/** 用同一套可观察条件给商品池和待办提供下一步，不把建议当成已完成的运营阶段。 */
export function missingProductInfo(product: Product): string[] {
  return [
    product.store_id === null ? "店铺" : "",
    product.price === null ? "售价" : "",
    product.selling_points.length === 0 ? "卖点" : "",
    !product.external_product_id ? "平台 ID" : "",
  ].filter(Boolean);
}

export function productNextAction(product: Product) {
  const base = `/products/${product.id}`;
  if (product.operations?.low_stock_count) return { label: "处理库存", href: `${base}?tab=overview#sku-inventory` };
  if (missingProductInfo(product).length) return { label: "补齐资料", href: `${base}?tab=overview&drawer=edit` };
  if (product.operations?.stage === "复盘优化") return { label: "查看复盘", href: `${base}?tab=review` };
  if (["投放中", "投放准备"].includes(product.operations?.stage ?? "")) return { label: "查看投放", href: `${base}?tab=ads` };
  return { label: "准备素材", href: `${base}?tab=main-images` };
}
