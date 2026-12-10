import { Megaphone } from "lucide-react";

import { PerformanceTrendPanel } from "@/components/charts/performance-trend-panel";
import { PerformanceImportForm } from "@/components/performance-import-form";
import { PerformanceRecordForm } from "@/components/performance-record-form";
import { ReviewReportEditForm } from "@/components/review-report-edit-form";
import { Notice } from "@/components/ui/notice";
import { isDemoPerformanceRecord } from "@/lib/performance-trend";

import { ReviewList } from "../common";
import { PerformanceImportAlert, PerformanceSummaryCards } from "../performance";
import { adExperimentTitle, creativePlanTitle, formatDecimal, formatMoney, formatPercent, promotionLinkTitle, summarizePerformance } from "../../_lib/product-detail";
import type { ProductTabProps } from "../../_lib/product-detail";

/** 「review」页签：从商品详情页拆出，只在这个页签打开时计算它需要的数据。 */
export function ReviewTab({ product, canEdit, resolvedSearchParams }: ProductTabProps) {
  const performanceSummary = summarizePerformance(product.performance_records);
  const performanceRecords = [...product.performance_records].sort((a, b) => b.id - a.id).slice(0, 5);
  const latestReviewReport = [...product.review_reports].sort((a, b) => b.id - a.id)[0];
  return (
    <section className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[420px_minmax(0,1fr)]">
      <div className="grid gap-6">
        <div className="rounded-md border border-slate-200 bg-white p-6">
          <PerformanceRecordForm
            productId={product.id}
            creativePlans={product.creative_plans}
            generatedAssets={product.generated_assets}
            promotionLinks={product.promotion_links}
            adExperiments={product.ad_experiments}
            canEdit={canEdit}
          />
        </div>
        <div className="rounded-md border border-slate-200 bg-white p-6">
          <PerformanceImportForm productId={product.id} canEdit={canEdit} />
        </div>
      </div>

      <div className="min-w-0 rounded-md border border-slate-200 bg-white p-6">
        <PerformanceImportAlert
          count={resolvedSearchParams?.count}
          importStatus={resolvedSearchParams?.import}
          performanceStatus={resolvedSearchParams?.performance}
        />
        {product.performance_records.some(isDemoPerformanceRecord) ? <div className="mb-4"><Notice tone="warning">本商品含演示数据，以下汇总、趋势及基于这些数据生成的复盘不能代表真实业绩。</Notice></div> : null}
        <PerformanceSummaryCards summary={performanceSummary} />
        <PerformanceTrendPanel records={product.performance_records} />
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold">投放复盘</h2>
            <p className="mt-1 text-sm text-slate-500">
              录入经营数据后生成周期复盘，判断下一步换图、调价还是调人群
            </p>
          </div>
          {canEdit ? (
            <form action={`/products/${product.id}/review-reports/generate`} method="post" data-pending-text="正在生成复盘报告，通常需要 20–60 秒，请不要关闭页面…">
            <button
              type="submit"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              <Megaphone className="h-4 w-4" aria-hidden="true" />
              生成复盘
            </button>
            </form>
          ) : null}
        </div>

        {latestReviewReport ? (
          <div className="mt-5 grid gap-4">
            <div className="rounded-md border border-amber-100 bg-amber-50 p-4">
              <p className="text-xs font-medium text-amber-700">
                {latestReviewReport.period_start} 至 {latestReviewReport.period_end}
              </p>
              <p className="mt-2 text-sm leading-6 text-slate-800">{latestReviewReport.summary}</p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <ReviewList title="复盘洞察" items={latestReviewReport.insights} />
              <ReviewList title="下一步动作" items={latestReviewReport.next_actions} accent />
            </div>

            {canEdit ? (
              <details className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
              <summary className="cursor-pointer text-sm font-medium text-slate-700">
                编辑复盘
              </summary>
                <ReviewReportEditForm productId={product.id} report={latestReviewReport} />
              </details>
            ) : null}
          </div>
        ) : (
          <div className="mt-5 rounded-md border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
            暂无复盘报告。先录入一条经营数据，再生成复盘。
          </div>
        )}

        <div className="mt-6 overflow-hidden rounded-md border border-slate-200">
          <div className="grid grid-cols-[1fr_0.9fr_0.8fr_0.8fr_0.55fr_0.55fr_0.55fr_0.55fr] bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-500">
            <span>周期</span>
            <span>实验</span>
            <span>素材</span>
            <span>链接</span>
            <span>CTR</span>
            <span>转化率</span>
            <span>花费</span>
            <span>ROI</span>
          </div>

          {performanceRecords.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-slate-500">
              还没有经营数据。录入后这里会展示最近 5 条记录。
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {performanceRecords.map((record) => (
                <div
                  key={record.id}
                  className="grid min-h-14 grid-cols-[1fr_0.9fr_0.8fr_0.8fr_0.55fr_0.55fr_0.55fr_0.55fr] items-center px-4 py-3 text-sm"
                >
                  <span className="text-slate-700">
                    {record.period_start} 至 {record.period_end}
                    {isDemoPerformanceRecord(record) ? <span className="mt-1 block text-xs text-amber-700">演示数据</span> : null}
                  </span>
                  <span className="line-clamp-1 text-slate-600">
                    {adExperimentTitle(product.ad_experiments, record.ad_experiment_id)}
                  </span>
                  <span className="line-clamp-1 text-slate-600">
                    {creativePlanTitle(product.creative_plans, record.creative_plan_id)}
                  </span>
                  <span className="line-clamp-1 text-slate-600">
                    {promotionLinkTitle(product.promotion_links, record.promotion_link_id)}
                  </span>
                  <span className="font-medium text-slate-800">{formatPercent(record.ctr)}</span>
                  <span className="font-medium text-slate-800">
                    {formatPercent(record.conversion_rate)}
                  </span>
                  <span className="text-slate-700">{formatMoney(record.spend)}</span>
                  <span className="font-semibold text-slate-950">{formatDecimal(record.roi)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
