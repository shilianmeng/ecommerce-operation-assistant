"use client";

import { useState } from "react";

type ProductOption = { id: number; name: string; store_id: number | null };
type StoreOption = { id: number; name: string };

const selectClass = "h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm disabled:bg-slate-100";

/**
 * 商品和店铺选择器：按工作流声明的 required_context_any 只渲染需要的字段。
 * 商品和店铺都需要时，商品列表按所选店铺筛选；先选商品则自动带出所属店铺，避免提交不匹配的组合。
 * optional 用于“一句话下目标”：两个都显示但都可以不选。
 */
export function WorkflowContextSelectors({
  requiredContext,
  products,
  stores,
  disabled = false,
  optional = false,
}: {
  requiredContext: string[];
  products: ProductOption[];
  stores: StoreOption[];
  disabled?: boolean;
  optional?: boolean;
}) {
  const known = requiredContext.filter((key) => key === "product_id" || key === "store_id");
  const needProduct = known.length === 0 || known.includes("product_id");
  const needStore = known.length === 0 || known.includes("store_id");
  const linked = needProduct && needStore;

  const [storeId, setStoreId] = useState("");
  const [productId, setProductId] = useState("");

  const visibleProducts = linked && storeId ? products.filter((product) => String(product.store_id) === storeId) : products;

  function handleStoreChange(value: string) {
    setStoreId(value);
    if (linked && productId) {
      const current = products.find((product) => String(product.id) === productId);
      if (!current || String(current.store_id) !== value) setProductId("");
    }
  }

  function handleProductChange(value: string) {
    setProductId(value);
    if (linked && value && !storeId) {
      const picked = products.find((product) => String(product.id) === value);
      if (picked?.store_id != null) setStoreId(String(picked.store_id));
    }
  }

  return (
    <div className={`grid gap-3 ${optional ? "sm:grid-cols-2" : ""}`}>
      {needStore ? (
        <select name="store_id" required={!optional} disabled={disabled} value={storeId} onChange={(event) => handleStoreChange(event.target.value)} className={selectClass} aria-label="店铺">
          <option value="">{optional ? "店铺（可不选）" : "选择店铺"}</option>
          {stores.map((store) => <option key={store.id} value={store.id}>{store.name}</option>)}
        </select>
      ) : null}
      {needProduct ? (
        <select name="product_id" required={!optional} disabled={disabled} value={productId} onChange={(event) => handleProductChange(event.target.value)} className={selectClass} aria-label="商品">
          <option value="">{linked && storeId && visibleProducts.length === 0 ? "该店铺下暂无商品" : optional ? "商品（可不选）" : "选择商品"}</option>
          {visibleProducts.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
        </select>
      ) : null}
    </div>
  );
}
