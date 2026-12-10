import { ArrowRight, Boxes } from "lucide-react";
import Link from "next/link";

import { StatusBadge } from "@/components/ui/notice";
import { platformFilters, platformLabels, withQuery } from "@/lib/labels";
import { productNextAction } from "@/lib/product-next-action";
import type { Platform, Product, Store } from "@/types";

/**
 * 商品池：一条筛选栏（平台 + 店铺）加商品表。
 * 筛选仍然是原来的 ?platform= / ?store= 参数，大屏是表格，小屏自动变成卡片。
 */
export function ProductPool({
  basePath,
  products,
  stores,
  selectedPlatform,
  selectedStoreId,
  actions,
}: {
  basePath: string;
  products: Product[];
  stores: Store[];
  selectedPlatform: "all" | Platform;
  selectedStoreId: number | null;
  actions?: React.ReactNode;
}) {
  const storeById = new Map(stores.map((store) => [store.id, store]));
  const filteredProducts = products.filter((product) => {
    if (selectedPlatform !== "all" && product.platform !== selectedPlatform) return false;
    if (selectedStoreId !== null && product.store_id !== selectedStoreId) return false;
    return true;
  });
  const platformParam = selectedPlatform === "all" ? null : selectedPlatform;

  return (
    <section id="products" className="rounded-lg border border-slate-200 bg-white">
      <div className="flex flex-col gap-3 border-b border-slate-200 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold text-slate-950">商品池</h2>
          <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
            <Boxes className="h-3.5 w-3.5" aria-hidden="true" />
            {filteredProducts.length} / {products.length}
          </span>
        </div>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>

      <div className="flex flex-col gap-2 border-b border-slate-200 bg-slate-50/60 px-4 py-3">
        <FilterRow label="平台">
          {platformFilters.map((platform) => (
            <FilterChip
              key={platform.value}
              href={withQuery(basePath, {
                platform: platform.value === "all" ? null : platform.value,
                store: selectedStoreId,
              })}
              active={selectedPlatform === platform.value}
            >
              {platform.label}
            </FilterChip>
          ))}
        </FilterRow>
        {stores.length > 0 ? (
          <FilterRow label="店铺">
            <FilterChip href={withQuery(basePath, { platform: platformParam })} active={selectedStoreId === null}>
              全部店铺
            </FilterChip>
            {stores.map((store) => (
              <FilterChip
                key={store.id}
                href={withQuery(basePath, { platform: platformParam, store: store.id })}
                active={selectedStoreId === store.id}
              >
                {store.name}
              </FilterChip>
            ))}
          </FilterRow>
        ) : null}
      </div>

      <div className="hidden grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)_0.8fr_1fr_1fr_100px] gap-3 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-500 lg:grid">
        <span>商品</span>
        <span>店铺</span>
        <span>运营阶段</span>
        <span>库存状态</span>
        <span>最近一期 ROI</span>
        <span className="text-right">下一步</span>
      </div>

      {filteredProducts.length === 0 ? (
        <div className="px-4 py-12 text-center text-sm text-slate-500">当前筛选下没有商品，可以新建商品或切换筛选条件。</div>
      ) : (
        <ul className="divide-y divide-slate-200">
          {filteredProducts.map((product) => {
            const store = product.store_id ? storeById.get(product.store_id) : null;
            const ops = product.operations;
            const action = productNextAction(product);
            return (
              <li
                key={product.id}
                className="grid gap-3 px-4 py-3 text-sm lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)_0.8fr_1fr_1fr_100px] lg:items-center"
              >
                <div className="min-w-0 break-words">
                  <Link href={`/products/${product.id}`} className="font-medium text-slate-950 hover:text-indigo-700">
                    {product.name}
                  </Link>
                  <p className="mt-1 text-xs text-slate-500">{platformLabels[product.platform]} · {product.category ?? "未分类"} · {product.price !== null ? `¥${product.price}` : "售价未填"}</p>
                </div>
                <span className="min-w-0 break-words text-slate-600">
                  <span className="text-xs text-slate-400 lg:hidden">店铺：</span>
                  {store?.name ?? <span className="text-amber-700">未绑定</span>}
                </span>
                <div><StatusBadge tone={ops?.stage === "待补资料" ? "todo" : ops?.stage === "投放中" ? "running" : "idle"} label={ops?.stage ?? "暂无数据"} /></div>
                <div className="text-xs">
                  {!ops || ops.inventory_count === 0 ? <span className="text-slate-500">暂无库存数据</span> : <>
                    <StatusBadge tone={ops.low_stock_count ? "todo" : "done"} label={ops.low_stock_count ? `${ops.low_stock_count} 个 SKU 预警` : "库存正常"} />
                    <p className="mt-1 text-slate-500">可用 {ops.available_quantity}{ops.inventory_count < ops.sku_count ? "（部分 SKU）" : ""}</p>
                  </>}
                </div>
                <div className="text-xs text-slate-500">
                  <span className="lg:hidden">最近一期 ROI：</span>
                  <span className="font-medium text-slate-950">{ops?.latest_roi != null ? Number(ops.latest_roi).toFixed(2) : "暂无数据"}</span>
                  {ops?.latest_period_end ? <p className="mt-1" title={`${ops.latest_period_start} 至 ${ops.latest_period_end}`}>截至 {ops.latest_period_end}</p> : null}
                  {ops?.latest_is_demo ? <span className="mt-1 inline-block rounded bg-amber-50 px-1.5 text-amber-800">含演示数据</span> : null}
                </div>
                <div className="lg:text-right">
                  <Link href={action.href} className="btn-secondary h-8 px-2.5 text-xs">
                    {action.label}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="w-10 shrink-0 text-xs font-medium text-slate-500">{label}</span>
      {children}
    </div>
  );
}

function FilterChip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      className={`inline-flex h-7 items-center rounded-md border px-2.5 text-xs font-medium transition ${
        active ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
      }`}
    >
      {children}
    </Link>
  );
}
