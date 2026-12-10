import { formatInteger, formatNumberDecimal, formatNumberMoney, formatNumberPercent } from "../_lib/product-detail";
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
