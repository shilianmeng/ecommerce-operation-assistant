import type { PerformanceRecord } from "@/types";

import { formatInteger, formatNumberDecimal, formatNumberMoney, formatNumberPercent, numberValue } from "../_lib/product-detail";
import type { PerformanceSummary } from "../_lib/product-detail";

/* 商品详情页的展示组件（performance），从 page.tsx 拆出。 */

/** 渲染 PerformanceImportAlert 组件，集中展示经营数据导入提示所需的数据、状态和操作入口。 */
export function PerformanceImportAlert({
  count,
  importStatus,
  performanceStatus,
}: {
  count?: string;
  importStatus?: string;
  performanceStatus?: string;
}) {
  if (importStatus === "success") {
    return (
      <div className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
        已导入 {count ?? "多"} 条经营数据。
      </div>
    );
  }

  if (importStatus === "empty") {
    return (
      <div className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-700">
        CSV 中没有可导入的数据，请检查日期列和表头。
      </div>
    );
  }

  if (importStatus === "failed" || performanceStatus === "failed") {
    return (
      <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
        数据保存失败，请检查日期、数字格式和素材 ID 是否属于当前商品。
      </div>
    );
  }

  return null;
}

/** 渲染 PerformanceSummaryCards 组件，集中展示经营数据汇总cards所需的数据、状态和操作入口。 */
export function PerformanceSummaryCards({ summary }: { summary: PerformanceSummary }) {
  if (summary.recordCount === 0) {
    return null;
  }

  const items = [
    { label: "数据周期", value: `${summary.recordCount} 条` },
    { label: "总曝光", value: formatInteger(summary.impressions) },
    { label: "整体 CTR", value: formatNumberPercent(summary.ctr) },
    { label: "总成交", value: formatInteger(summary.conversions) },
    { label: "总花费", value: formatNumberMoney(summary.spend) },
    { label: "整体 ROI", value: formatNumberDecimal(summary.roi) },
  ];

  return (
    <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((item) => (
        <div key={item.label} className="rounded-md border border-slate-200 bg-slate-50 px-4 py-3">
          <p className="text-xs text-slate-500">{item.label}</p>
          <p className="mt-1 text-lg font-semibold text-slate-950">{item.value}</p>
        </div>
      ))}
    </div>
  );
}

/** 渲染 PerformanceTrendPanel 组件，集中展示经营数据趋势面板所需的数据、状态和操作入口。 */
export function PerformanceTrendPanel({ records }: { records: PerformanceRecord[] }) {
  const trendRecords = [...records]
    .sort((a, b) => a.period_end.localeCompare(b.period_end) || a.id - b.id)
    .slice(-5);

  if (trendRecords.length < 2) {
    return null;
  }

  const roiValues = trendRecords.map((record) => numberValue(record.roi));
  const maxRoi = Math.max(...roiValues, 1);

  return (
    <div className="mb-5 rounded-md border border-slate-200 bg-white p-4">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-950">经营趋势</h2>
          <p className="mt-1 text-xs text-slate-500">查看最近 {trendRecords.length} 条数据的 CTR、转化率和 ROI 变化</p>
        </div>
        <span className="w-fit rounded-md bg-slate-100 px-2.5 py-1 text-xs text-slate-600">
          最近记录
        </span>
      </div>

      <div className="mt-4 grid gap-3">
        {trendRecords.map((record) => {
          const ctr = numberValue(record.ctr);
          const conversionRate = numberValue(record.conversion_rate);
          const roi = numberValue(record.roi);

          return (
            <div key={record.id} className="grid gap-2 rounded-md bg-slate-50 px-3 py-3">
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="font-medium text-slate-700">
                  {record.period_start} 至 {record.period_end}
                </span>
                <span className="text-slate-500">{record.conversions ?? 0} 单</span>
              </div>
              <TrendBar label="CTR" value={formatNumberPercent(ctr)} percent={Math.min(ctr / 0.08, 1) * 100} />
              <TrendBar
                label="转化"
                value={formatNumberPercent(conversionRate)}
                percent={Math.min(conversionRate / 0.08, 1) * 100}
              />
              <TrendBar label="ROI" value={formatNumberDecimal(roi)} percent={(roi / maxRoi) * 100} accent />
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** 渲染 TrendBar 组件，集中展示趋势bar所需的数据、状态和操作入口。 */
export function TrendBar({
  accent = false,
  label,
  percent,
  value,
}: {
  accent?: boolean;
  label: string;
  percent: number;
  value: string;
}) {
  return (
    <div className="grid grid-cols-[52px_1fr_54px] items-center gap-2 text-xs">
      <span className="text-slate-500">{label}</span>
      <div className="h-2 overflow-hidden rounded-full bg-white">
        <div
          className={`h-full rounded-full ${accent ? "bg-emerald-500" : "bg-sky-500"}`}
          style={{ width: `${Math.max(4, Math.min(percent, 100))}%` }}
        />
      </div>
      <span className="text-right font-medium text-slate-700">{value}</span>
    </div>
  );
}
