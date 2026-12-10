import { RefreshCw } from "lucide-react";

import type { Competitor, CompetitorMonitor } from "@/types";

import { formatDateTime, formatNumberMoney } from "../_lib/product-detail";
import type { CompetitorInsights } from "../_lib/product-detail";

/* 商品详情页的展示组件（competitors），从 page.tsx 拆出。 */

/** 渲染 CompetitorImportAlert 组件，集中展示竞品导入提示所需的数据、状态和操作入口。 */
export function CompetitorImportAlert({
  competitorStatus,
  importStatus,
}: {
  competitorStatus?: string;
  importStatus?: string;
}) {
  if (importStatus === "queued") {
    return (
      <div className="mb-4 rounded-md border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-700">
        已创建竞品链接解析任务，可在任务中心查看后续处理结果。
      </div>
    );
  }

  if (importStatus === "success") {
    return (
      <div className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
        已解析链接并添加为竞品。
      </div>
    );
  }

  if (importStatus === "failed") {
    return (
      <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
        竞品链接解析失败。可换一个公开商品页，或先用手动表单录入关键字段。
      </div>
    );
  }

  if (competitorStatus === "failed") {
    return (
      <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
        竞品保存失败，请检查名称、链接和价格格式。
      </div>
    );
  }

  return null;
}

/** 渲染 CompetitorInsightsPanel 组件，集中展示竞品洞察面板所需的数据、状态和操作入口。 */
export function CompetitorInsightsPanel({ insights }: { insights: CompetitorInsights }) {
  if (insights.competitorCount === 0) {
    return null;
  }

  return (
    <div className="mb-5 rounded-md border border-slate-200 bg-slate-50 p-4">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-950">竞品洞察</h2>
          <p className="mt-1 text-xs text-slate-500">基于当前竞品记录汇总价格带、卖点频次和数据完整度</p>
        </div>
        <span className="w-fit rounded-md bg-white px-2.5 py-1 text-xs text-slate-600">
          完整度 {insights.completeness}%
        </span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <InsightMetric label="竞品数量" value={`${insights.competitorCount} 个`} />
        <InsightMetric
          label="价格带"
          value={
            insights.priceSampleCount > 0
              ? `${formatNumberMoney(insights.minPrice ?? 0)} - ${formatNumberMoney(insights.maxPrice ?? 0)}`
              : "待补充"
          }
        />
        <InsightMetric
          label="均价"
          value={insights.averagePrice === null ? "待补充" : formatNumberMoney(insights.averagePrice)}
        />
        <InsightMetric label="价格位置" value={`低于 ${insights.higherCount} 个，高于 ${insights.cheaperCount} 个`} />
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {insights.topSellingPoints.length > 0 ? (
          insights.topSellingPoints.map((point) => (
            <span key={point.name} className="rounded-md bg-white px-2.5 py-1 text-xs text-slate-700">
              {point.name} × {point.count}
            </span>
          ))
        ) : (
          <span className="rounded-md bg-white px-2.5 py-1 text-xs text-slate-500">
            待补充竞品卖点
          </span>
        )}
      </div>
    </div>
  );
}

/** 渲染 CompetitorMonitorPanel 组件，集中展示竞品monitor面板所需的数据、状态和操作入口。 */
export function CompetitorMonitorPanel({
  competitors,
  monitors,
  productId,
  canEdit,
}: {
  competitors: Competitor[];
  monitors: CompetitorMonitor[];
  productId: number;
  canEdit: boolean;
}) {
  const monitorByCompetitor = new Map(monitors.map((monitor) => [monitor.competitor_id, monitor]));

  if (competitors.length === 0) {
    return null;
  }

  return (
    <div className="mt-5 rounded-md border border-slate-200 bg-slate-50 p-4">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-950">竞品监控</h2>
          <p className="mt-1 text-xs text-slate-500">保存监控频率和快照，检查时只解析已录入的公开链接</p>
        </div>
        <span className="w-fit rounded-md bg-white px-2.5 py-1 text-xs text-slate-600">
          已启用 {monitors.filter((monitor) => monitor.status === "active").length} 个
        </span>
      </div>

      <div className="mt-4 divide-y divide-slate-200 overflow-hidden rounded-md border border-slate-200 bg-white">
        {competitors.map((competitor) => {
          const monitor = monitorByCompetitor.get(competitor.id);
          const latestSnapshot = monitor?.snapshots?.[0];

          return (
            <div key={competitor.id} className="grid gap-3 px-4 py-3 text-sm lg:grid-cols-[1.1fr_0.9fr_1.4fr_auto] lg:items-center">
              <div>
                <p className="font-medium text-slate-950">{competitor.name}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {monitor ? `每 ${monitor.interval_days} 天检查` : competitor.url ? "可启用监控" : "缺少链接"}
                </p>
              </div>
              <div className="text-xs text-slate-500">
                <p>上次：{monitor?.last_checked_at ? formatDateTime(monitor.last_checked_at) : "-"}</p>
                <p className="mt-1">下次：{monitor?.next_check_at ? formatDateTime(monitor.next_check_at) : "-"}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {latestSnapshot?.error ? (
                  <span className="rounded-md bg-rose-50 px-2 py-1 text-xs text-rose-700">{latestSnapshot.error}</span>
                ) : (
                  (latestSnapshot?.changes ?? ["暂无快照"]).slice(0, 3).map((change) => (
                    <span key={change} className="rounded-md bg-sky-50 px-2 py-1 text-xs text-sky-700">
                      {change}
                    </span>
                  ))
                )}
              </div>
              <div className="flex gap-2">
                {canEdit && monitor ? (
                  <form action={`/products/${productId}/competitor-monitors/${monitor.id}/run`} method="post">
                    <button
                      type="submit"
                      className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-indigo-600 px-3 text-xs font-semibold text-white transition hover:bg-indigo-700"
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      检查
                    </button>
                  </form>
                ) : canEdit ? (
                  <form action={`/products/${productId}/competitors/${competitor.id}/monitor`} method="post" className="flex gap-2">
                    <input type="hidden" name="interval_days" value="1" />
                    <button
                      type="submit"
                      disabled={!competitor.url}
                      className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-white px-3 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400"
                    >
                      启用
                    </button>
                  </form>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** 渲染 InsightMetric 组件，集中展示洞察指标所需的数据、状态和操作入口。 */
export function InsightMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-slate-200 bg-white px-3 py-2">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-semibold text-slate-950">{value}</p>
    </div>
  );
}
