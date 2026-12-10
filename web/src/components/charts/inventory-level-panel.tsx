import { AlertTriangle, CheckCircle2, CircleX } from "lucide-react";
import Link from "next/link";

import type { StoreInventoryRow } from "@/types";

const AXIS_MAX = 3;
const VISIBLE_ROWS = 8;
const LEVELS = {
  out: { label: "无可用", color: "#e11d48", icon: CircleX, iconClass: "text-rose-600" },
  low: { label: "低库存", color: "#d97706", icon: AlertTriangle, iconClass: "text-amber-600" },
  ok: { label: "正常", color: "#4f46e5", icon: CheckCircle2, iconClass: "text-indigo-600" },
} as const;

/** 同一行展示库存数字与水位，无预警线的 SKU 也保留在列表中。 */
export function InventoryLevelPanel({ storeId, rows, lowOnly = false }: {
  storeId: number;
  rows: StoreInventoryRow[];
  lowOnly?: boolean;
}) {
  const lowCount = rows.filter((row) => row.is_low_stock).length;
  const urgency = (row: StoreInventoryRow) => row.available_quantity <= 0
    ? -1 : row.warning_threshold > 0 ? row.available_quantity / row.warning_threshold : Infinity;
  const sorted = rows.filter((row) => !lowOnly || row.is_low_stock)
    .sort((a, b) => urgency(a) - urgency(b) || a.sku_id - b.sku_id);
  const rest = sorted.slice(VISIBLE_ROWS);

  return (
    <section id="inventory-list" className="scroll-mt-24 rounded-md border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-950">库存概览与水位</h2>
          <p className="mt-1 text-sm text-slate-500">共 {rows.length} 个 SKU，低库存 {lowCount} 个。最紧张的排在最前，点一行进入商品维护。</p>
        </div>
        <div className="flex flex-wrap gap-2" aria-label="库存筛选">
          <Link href={`/stores/${storeId}#inventory-list`} aria-current={!lowOnly ? "page" : undefined} className={!lowOnly ? "btn-primary" : "btn-secondary"}>全部库存</Link>
          <Link href={`/stores/${storeId}?inventory=low#inventory-list`} aria-current={lowOnly ? "page" : undefined} className={lowOnly ? "btn-primary" : "btn-secondary"}>只看低库存</Link>
        </div>
      </div>
      <div className="mt-4 hidden gap-4 border-b border-slate-200 pb-2 text-xs font-medium text-slate-500 lg:grid lg:grid-cols-[minmax(0,1.1fr)_64px_64px_64px_minmax(0,1fr)]">
        <span>SKU / 商品</span><span className="text-right">现货</span><span className="text-right">锁定</span><span className="text-right">可用</span><span>水位 / 预警线</span>
      </div>
      {sorted.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-500">{lowOnly ? "当前没有低库存 SKU。" : "还没有 SKU 库存数据，可从商品详情创建 SKU 并登记库存。"}</p>
      ) : (
        <>
          <ul className="mt-2 divide-y divide-slate-100">
            {sorted.slice(0, VISIBLE_ROWS).map((row) => <LevelRow key={row.sku_id} row={row} />)}
          </ul>
          {rest.length > 0 ? (
            <details className="mt-2">
              <summary className="w-fit cursor-pointer text-sm font-medium text-indigo-700">其余 {rest.length} 个 SKU</summary>
              <ul className="divide-y divide-slate-100">{rest.map((row) => <LevelRow key={row.sku_id} row={row} />)}</ul>
            </details>
          ) : null}
        </>
      )}
      <p className="mt-3 text-xs leading-5 text-slate-500">可用库存 = 现货 − 锁定。竖线为各 SKU 的预警线，横条最多显示到预警线的 3 倍。</p>
    </section>
  );
}

function LevelRow({ row }: { row: StoreInventoryRow }) {
  const level = LEVELS[row.available_quantity <= 0 ? "out" : row.is_low_stock ? "low" : "ok"];
  const Icon = level.icon;
  const tracked = row.warning_threshold > 0;
  const share = tracked ? Math.min(Math.max(row.available_quantity / row.warning_threshold / AXIS_MAX, 0), 1) : 0;

  return (
    <li>
      <Link
        href={`/products/${row.product_id}?tab=overview#sku-${row.sku_id}`}
        className="grid grid-cols-3 items-center gap-x-4 gap-y-2 rounded-md py-3 text-sm hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-600 lg:grid-cols-[minmax(0,1.1fr)_64px_64px_64px_minmax(0,1fr)]"
      >
        <span className="col-span-3 min-w-0 lg:col-span-1">
          <span className="block break-words font-medium text-slate-900">{row.sku_name}</span>
          <span className="mt-1 block break-all text-xs text-slate-500">{row.product_name} · {row.sku_code}</span>
        </span>
        <span className="tabular-nums text-slate-600 lg:text-right"><span className="text-xs lg:hidden">现货 </span>{row.quantity}</span>
        <span className="tabular-nums text-slate-600 lg:text-right"><span className="text-xs lg:hidden">锁定 </span>{row.locked_quantity}</span>
        <span className="tabular-nums font-semibold text-slate-950 lg:text-right"><span className="text-xs font-normal lg:hidden">可用 </span>{row.available_quantity}</span>
        <span className="col-span-3 lg:col-span-1">
          <span className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span className={`inline-flex items-center gap-1 ${level.iconClass}`}><Icon className="h-3.5 w-3.5" aria-hidden="true" />{!tracked && row.available_quantity > 0 ? "未设预警线" : level.label}</span>
            <span>{tracked ? `预警线 ${row.warning_threshold}` : "未设置预警线"}</span>
          </span>
          {tracked ? (
            <span className="relative mt-2 block h-3 rounded-r bg-slate-100" aria-hidden="true">
              <span className="absolute inset-y-0 left-0 rounded-r" style={{ width: `${share * 100}%`, backgroundColor: level.color }} />
              <span className="absolute -inset-y-0.5 left-1/3 w-0.5 -translate-x-1/2 bg-slate-700 ring-1 ring-white" />
            </span>
          ) : null}
        </span>
      </Link>
    </li>
  );
}
