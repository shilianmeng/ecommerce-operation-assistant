import { Megaphone } from "lucide-react";
import { Notice } from "@/components/ui/notice";
import { isDemoPerformanceRecord } from "@/lib/performance-trend";

import { AdAssetRecommendationPanel, AdExperimentPanel, AdLinkRecommendationPanel, AdObjectList, AdTextList, AdWorkflowPanel, BudgetPlan } from "../ads";
import { PlanField } from "../common";
import { adRecommendationConfirmationLabel, adRecommendationConfirmationTone, contentList, contentObjects, formatDateTime, planText } from "../../_lib/product-detail";
import type { ProductTabProps } from "../../_lib/product-detail";

/** 「ads」页签：从商品详情页拆出，只在这个页签打开时计算它需要的数据。 */
export function AdsTab({ product, adExperimentDashboard, canEdit, resolvedSearchParams }: ProductTabProps) {
  const latestAdRecommendation = [...product.ad_recommendations].sort((a, b) => b.id - a.id)[0];
  const adExperiments = [...product.ad_experiments].sort((a, b) => b.id - a.id);
  return (
    <section className="rounded-md border border-slate-200 bg-white p-6">
      {product.performance_records.some(isDemoPerformanceRecord) ? <div className="mb-4"><Notice tone="warning">本商品含演示数据，相关实验指标和投放建议不能代表真实经营结果。</Notice></div> : null}
      <AdWorkflowPanel product={product} />
      <AdLinkRecommendationPanel
        links={product.promotion_links}
        records={product.performance_records}
      />
      <AdAssetRecommendationPanel
        assets={product.generated_assets}
        records={product.performance_records}
      />
      <AdExperimentPanel
        experiments={adExperiments}
        dashboard={adExperimentDashboard}
        assets={product.generated_assets}
        links={product.promotion_links}
        productId={product.id}
        status={resolvedSearchParams?.experiment}
        canEdit={canEdit}
      />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold">投放建议</h2>
          <p className="mt-1 text-sm text-slate-500">
            基于诊断、素材方向和经营数据，生成下一轮人群、预算、素材测试和风控建议
          </p>
        </div>
        {canEdit ? (
          <form action={`/products/${product.id}/ad-recommendations/generate`} method="post" data-pending-text="正在生成投放建议，通常需要 20–60 秒，请不要关闭页面…">
          <button
            type="submit"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <Megaphone className="h-4 w-4" aria-hidden="true" />
            生成投放建议
          </button>
          </form>
        ) : null}
      </div>

      {latestAdRecommendation ? (
        <div className="mt-5 grid gap-4">
          <div className="rounded-md border border-emerald-100 bg-emerald-50 p-4">
            <p className="text-xs font-medium text-emerald-700">
              {latestAdRecommendation.source === "llm" ? "LLM 生成" : "规则生成"}
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-800">{latestAdRecommendation.summary}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span
                className={`${adRecommendationConfirmationTone(latestAdRecommendation.confirmation_status)} rounded-md px-2 py-1 text-xs font-medium`}
              >
                {adRecommendationConfirmationLabel(latestAdRecommendation.confirmation_status)}
              </span>
              {latestAdRecommendation.confirmed_at ? (
                <span className="rounded-md bg-white px-2 py-1 text-xs text-slate-500">
                  {formatDateTime(latestAdRecommendation.confirmed_at)}
                </span>
              ) : null}
            </div>
            {latestAdRecommendation.confirmation_note ? (
              <p className="mt-2 text-xs leading-5 text-slate-600">{latestAdRecommendation.confirmation_note}</p>
            ) : null}
          </div>
          <details className="rounded-md border border-slate-200 px-4 py-3">
            <summary className="cursor-pointer text-sm font-medium text-indigo-700">查看完整建议（人群、预算、素材与风险）</summary>
            <div className="mt-4 grid gap-4">
              <PlanField label="本轮目标" value={planText(latestAdRecommendation.content, "objective")} highlight />
              <div className="grid gap-4 lg:grid-cols-2">
                <AdObjectList title="人群建议" items={contentObjects(latestAdRecommendation.content, "audience_segments")} />
                <BudgetPlan content={latestAdRecommendation.content} />
                <AdObjectList title="素材测试" items={contentObjects(latestAdRecommendation.content, "creative_tests")} />
                <AdTextList title="出价策略" items={contentList(latestAdRecommendation.content, "bid_strategy")} />
                <AdTextList title="风险控制" items={contentList(latestAdRecommendation.content, "risk_controls")} />
                <AdTextList title="下一步动作" items={contentList(latestAdRecommendation.content, "next_steps")} accent />
              </div>
            </div>
          </details>
          {canEdit ? (
            <details className="rounded-md border border-slate-200 bg-white px-4 py-3">
            <summary className="cursor-pointer text-sm font-medium text-slate-700">人工确认建议</summary>
            <form
              action={`/products/${product.id}/ad-recommendations/${latestAdRecommendation.id}/confirmation`}
              method="post"
              className="mt-3 grid gap-3"
            >
              <label className="grid gap-1.5">
                <span className="text-xs font-medium text-slate-500">确认备注</span>
                <textarea
                  name="confirmation_note"
                  defaultValue={latestAdRecommendation.confirmation_note ?? ""}
                  rows={2}
                  className="resize-y rounded-md border border-slate-200 px-2 py-2 text-sm leading-5 outline-none focus:border-slate-400"
                  placeholder="记录确认人判断、预算边界或暂不执行原因"
                />
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  name="confirmation_status"
                  value="confirmed"
                  className="h-9 rounded-md bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  确认建议
                </button>
                <button
                  type="submit"
                  name="confirmation_status"
                  value="rejected"
                  className="h-9 rounded-md border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  暂不采纳
                </button>
              </div>
            </form>
            </details>
          ) : null}
        </div>
      ) : (
        <div className="mt-5 rounded-md border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-sm text-slate-500">
          还没有投放建议。建议先生成诊断、主图/视频方案，并录入至少一条经营数据。
        </div>
      )}
    </section>
  );
}
