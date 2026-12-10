import { AlertTriangle, CheckCircle2, CircleX } from "lucide-react";
import Link from "next/link";

import type { StoreInventoryRow } from "@/types";

/** 横轴画到预警线的 3 倍，所有 SKU 的预警线因此对齐在同一条竖线上。 */
const AXIS_MAX = 3;
const VISIBLE_ROWS = 8;

const LEVELS = {
  out: { label: "无可用", color: "#e11d48", icon: CircleX, iconClass: "text-rose-600" },
  low: { label: "低库存", color: "#d97706", icon: AlertTriangle, iconClass: "text-amber-600" },
  ok: { label: "正常", color: "#4f46e5", icon: CheckCircle2, iconClass: "text-indigo-600" },
} as const;

function levelOf(row: StoreInventoryRow): keyof typeof LEVELS {
  if (row.available_quantity <= 0) return "out";
  return row.is_low_stock ? "low" : "ok";
}

/** 店铺库存水位：每个 SKU 的可用库存和自己的预警线比，最紧张的排最前。 */
export function InventoryLevelPanel({ storeId, rows }: { storeId: number; rows: StoreInventoryRow[] }) {
  if (rows.length === 0) return null;

  const tracked = rows
    .filter((row) => row.warning_threshold > 0)
    .sort(
      (a, b) =>
        a.available_quantity / a.warning_threshold - b.available_quantity / b.warning_threshold || a.sku_id - b.sku_id,
    );
  const untrackedCount = rows.length - tracked.length;
  const lowCount = tracked.filter((row) => row.is_low_stock).length;
  const rest = tracked.slice(VISIBLE_ROWS);

  return (
    <section className="rounded-md border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-950">库存水位</h2>
          <p className="mt-1 text-sm text-slate-500">
            {tracked.length === 0
              ? "这些 SKU 都没有设置预警线，设置后才能判断库存是否紧张。"
              : lowCount > 0
                ? `${lowCount} 个 SKU 的可用库存已到或低于预警线，最紧张的排在最前。`
                : "可用库存都在预警线以上，最紧张的排在最前。"}
          </p>
        </div>
        {lowCount > 0 ? (
          <Link href={`/stores/${storeId}?inventory=low#inventory-list`} className="btn-secondary">
            只看低库存
          </Link>
        ) : null}
      </div>

      {tracked.length > 0 ? (
        <>
          <div className="mt-4 grid items-end gap-x-4 text-xs text-slate-500 sm:grid-cols-[220px_1fr_150px]">
            <span className="hidden sm:block">SKU</span>
            <div className="relative h-4" aria-hidden="true">
              <span className="absolute left-0">0</span>
              <span className="absolute left-1/3 -translate-x-1/2 font-medium text-slate-700">预警线</span>
              <span className="absolute left-2/3 -translate-x-1/2">2 倍</span>
              <span className="absolute right-0">3 倍以上</span>
            </div>
            <span className="hidden text-right sm:block">可用 / 预警线</span>
          </div>
          <ul className="mt-1">
            {tracked.slice(0, VISIBLE_ROWS).map((row) => (
              <LevelRow key={row.sku_id} row={row} />
            ))}
          </ul>
          {rest.length > 0 ? (
            <details>
              <summary className="mt-2 w-fit cursor-pointer text-sm font-medium text-slate-600 hover:text-slate-900">
                其余 {rest.length} 个 SKU
              </summary>
              <ul className="mt-1">
                {rest.map((row) => (
                  <LevelRow key={row.sku_id} row={row} />
                ))}
              </ul>
            </details>
          ) : null}
        </>
      ) : null}

      <p className="mt-3 text-xs text-slate-500">
        可用库存 = 现货 − 锁定。
        {tracked.length > 0 && untrackedCount > 0 ? `另有 ${untrackedCount} 个 SKU 没设预警线，没有画在图里。` : ""}
      </p>
    </section>
  );
}

/** 一行一个 SKU，整行可点，进入对应商品。 */
function LevelRow({ row }: { row: StoreInventoryRow }) {
  const level = LEVELS[levelOf(row)];
  const Icon = level.icon;
  const share = Math.min(Math.max(row.available_quantity / row.warning_threshold / AXIS_MAX, 0), 1);
  const detail = `${row.product_name} · ${row.sku_code}：现货 ${row.quantity}，锁定 ${row.locked_quantity}，可用 ${row.available_quantity}，预警线 ${row.warning_threshold}`;

  return (
    <li>
      <Link
        href={`/products/${row.product_id}?tab=overview`}
        title={detail}
        className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 rounded-md py-2 text-sm hover:bg-slate-50 sm:grid-cols-[220px_1fr_150px]"
      >
        <span className="min-w-0">
          <span className="block truncate font-medium text-slate-900">{row.sku_name}</span>
          <span className="block truncate text-xs text-slate-500">{row.product_name}</span>
        </span>
        <span className="relative order-last col-span-2 h-5 sm:order-none sm:col-span-1" aria-hidden="true">
          <span className="absolute inset-x-0 top-1 h-3 rounded-r bg-slate-100" />
          <span
            className="absolute left-0 top-1 h-3 rounded-r"
            style={{ width: `${share * 100}%`, backgroundColor: level.color }}
          />
          <span className="absolute inset-y-0 left-1/3 w-0.5 -translate-x-1/2 bg-slate-700 ring-1 ring-white" />
        </span>
        <span className="flex items-center justify-end gap-2 whitespace-nowrap text-xs text-slate-600">
          <span className="inline-flex items-center gap-1">
            <Icon className={`h-3.5 w-3.5 ${level.iconClass}`} aria-hidden="true" />
            {level.label}
          </span>
          <span className="tabular-nums">
            <strong className="text-sm font-semibold text-slate-950">{row.available_quantity}</strong> /{" "}
            {row.warning_threshold}
          </span>
        </span>
      </Link>
    </li>
  );
}
