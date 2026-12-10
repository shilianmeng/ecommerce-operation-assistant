import { ArrowRight, CheckCircle2, ExternalLink, Megaphone } from "lucide-react";
import Link from "next/link";

import type { AdExperiment, AdExperimentDashboard, GeneratedAsset, PerformanceRecord, ProductDetail, PromotionLink } from "@/types";

import { PlanField } from "./common";
import { InsightMetric } from "./competitors";
import { absoluteMediaUrl, adExperimentDecisionLabel, adExperimentStatusLabel, bestAssetRecommendation, buildAdWorkflowSteps, buildPromotionLinkAttribution, contentObjectList, contentObjectText, formatDateRange, formatDecimal, formatInteger, formatMoney, formatNumberDecimal, formatNumberPercent, formatPercent, generatedAssetTitle, promotionLinkTitle } from "../_lib/product-detail";

/* 商品详情页的展示组件（ads），从 page.tsx 拆出。 */

/** 渲染 AdTextList 组件，集中展示投放文本列表所需的数据、状态和操作入口。 */
export function AdTextList({
  title,
  items,
  accent = false,
}: {
  title: string;
  items: string[];
  accent?: boolean;
}) {
  return (
    <div className="rounded-md border border-slate-200 p-4">
      <p className="text-sm font-semibold text-slate-950">{title}</p>
      <div className="mt-3 space-y-2">
        {items.map((item) => (
          <p
            key={item}
            className={`rounded-md px-3 py-2 text-sm leading-6 ${
              accent ? "bg-emerald-50 text-emerald-800" : "bg-slate-50 text-slate-700"
            }`}
          >
            {item}
          </p>
        ))}
      </div>
    </div>
  );
}

/** 渲染 AdObjectList 组件，集中展示投放对象列表所需的数据、状态和操作入口。 */
export function AdObjectList({ title, items }: { title: string; items: Record<string, unknown>[] }) {
  return (
    <div className="rounded-md border border-slate-200 p-4">
      <p className="text-sm font-semibold text-slate-950">{title}</p>
      <div className="mt-3 space-y-3">
        {items.map((item, index) => (
          <div key={`${title}-${index}`} className="rounded-md bg-slate-50 px-3 py-3">
            <p className="text-sm font-medium text-slate-900">
              {contentObjectText(item, "name") || `方案 ${index + 1}`}
            </p>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              {contentObjectText(item, "rationale") ||
                contentObjectText(item, "hypothesis") ||
                contentObjectText(item, "asset_direction")}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[
                ...contentObjectList(item, "targeting"),
                contentObjectText(item, "success_metric"),
              ]
                .filter(Boolean)
                .map((value) => (
                  <span key={value} className="rounded-md bg-white px-2 py-1 text-xs text-slate-600">
                    {value}
                  </span>
                ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** 渲染 BudgetPlan 组件，集中展示预算方案所需的数据、状态和操作入口。 */
export function BudgetPlan({ content }: { content: Record<string, unknown> }) {
  const value = content.budget_plan;
  const budget = value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
  return (
    <div className="rounded-md border border-slate-200 p-4">
      <p className="text-sm font-semibold text-slate-950">预算计划</p>
      <div className="mt-3 space-y-2">
        <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm leading-6 text-emerald-800">
          {contentObjectText(budget, "daily_budget") || "先用小预算测试。"}
        </p>
        {contentObjectList(budget, "allocation").map((item) => (
          <p key={item} className="rounded-md bg-slate-50 px-3 py-2 text-sm leading-6 text-slate-700">
            {item}
          </p>
        ))}
        <p className="rounded-md bg-rose-50 px-3 py-2 text-sm leading-6 text-rose-800">
          {contentObjectText(budget, "stop_loss_rule") || "到达止损线及时暂停。"}
        </p>
      </div>
    </div>
  );
}

/** 渲染 AdWorkflowPanel 组件，集中展示投放工作流面板所需的数据、状态和操作入口。 */
export function AdWorkflowPanel({ product }: { product: ProductDetail }) {
  const steps = buildAdWorkflowSteps(product);
  const nextStep = steps.find((step) => !step.done) ?? steps[steps.length - 1];

  return (
    <div className="mb-5 rounded-md border border-slate-200 bg-slate-50 p-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-950">投放工作流</h2>
          <p className="mt-1 text-xs text-slate-500">
            从素材和链接生成实验计划，执行前必须人工确认，回填数据后再复盘。
          </p>
        </div>
        <Link
          href={nextStep.href}
          className="inline-flex h-9 w-fit items-center gap-2 rounded-md bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          {nextStep.done ? "查看复盘" : "继续处理"}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-4 grid gap-2 md:grid-cols-5">
        {steps.map((step) => (
          <Link
            key={step.title}
            href={step.href}
            className={`rounded-md border px-3 py-3 transition ${
              step.done ? "border-emerald-100 bg-emerald-50" : "border-slate-200 bg-white hover:bg-slate-50"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-slate-950">{step.title}</p>
              {step.done ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              ) : (
                <span className="h-2 w-2 rounded-full bg-amber-500" aria-hidden="true" />
              )}
            </div>
            <p className="mt-2 text-xs leading-5 text-slate-500">{step.hint}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

/** 渲染 AdLinkRecommendationPanel 组件，集中展示投放链接建议面板所需的数据、状态和操作入口。 */
export function AdLinkRecommendationPanel({
  links,
  records,
}: {
  links: PromotionLink[];
  records: PerformanceRecord[];
}) {
  const bestLink = buildPromotionLinkAttribution(links, records).find((row) => row.recordCount > 0);

  if (!bestLink) {
    return null;
  }

  return (
    <div className="mb-5 rounded-md border border-emerald-100 bg-emerald-50 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium text-emerald-700">推荐投放链接</p>
          <h2 className="mt-1 text-sm font-semibold text-slate-950">{bestLink.link.label}</h2>
          <p className="mt-2 text-sm leading-6 text-slate-700">
            已关联 {bestLink.recordCount} 条经营数据，ROI {formatNumberDecimal(bestLink.roi)}，
            CTR {formatNumberPercent(bestLink.ctr)}。下一轮投放可优先沿用该链接，并继续观察转化稳定性。
          </p>
        </div>
        <a
          href={bestLink.link.url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-9 w-fit shrink-0 items-center gap-2 rounded-md bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          打开链接
        </a>
      </div>
    </div>
  );
}

/** 渲染 AdAssetRecommendationPanel 组件，集中展示投放素材建议面板所需的数据、状态和操作入口。 */
export function AdAssetRecommendationPanel({
  assets,
  records,
}: {
  assets: GeneratedAsset[];
  records: PerformanceRecord[];
}) {
  const recommendation = bestAssetRecommendation(assets, records);

  if (!recommendation) {
    return null;
  }

  return (
    <div className="mb-5 rounded-md border border-sky-100 bg-sky-50 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium text-sky-700">推荐投放素材</p>
          <h2 className="mt-1 text-sm font-semibold text-slate-950">
            {recommendation.asset.title || "生成素材"}
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-700">
            当前素材 ROI {formatNumberDecimal(recommendation.roi)}，CTR {formatNumberPercent(recommendation.ctr)}。
            下一轮建议继续小步放量，并复制 2-3 个同结构不同卖点版本。
          </p>
        </div>
        <a
          href={absoluteMediaUrl(recommendation.asset.url)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-9 w-fit shrink-0 items-center gap-2 rounded-md bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          打开素材
        </a>
      </div>
    </div>
  );
}

/** 实验计划、回填数据和操作合为一份列表，按实验 ID 对齐。 */
export function AdExperimentPanel({
  experiments, dashboard, assets, links, productId, status, canEdit,
}: {
  experiments: AdExperiment[];
  dashboard: AdExperimentDashboard | null;
  assets: GeneratedAsset[];
  links: PromotionLink[];
  productId: number;
  status?: string;
  canEdit: boolean;
}) {
  const results = new Map(dashboard?.rows.map((row) => [row.ad_experiment_id, row]));
  return (
    <div className="mb-5 rounded-md border border-slate-200 bg-white p-4">
      {status === "generated" ? <p role="status" className="mb-3 text-sm text-emerald-700">已生成投放实验计划，实际投放前仍需人工确认。</p> : null}
      {status === "updated" ? <p role="status" className="mb-3 text-sm text-emerald-700">实验状态已更新。</p> : null}
      {status === "failed" ? <p role="alert" className="mb-3 text-sm text-rose-700">实验操作失败，请检查权限、素材和经营数据后重试。</p> : null}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-950">投放实验</h2>
          <p className="mt-1 text-xs text-slate-500">共 {experiments.length} 条 · {dashboard ? `${dashboard.measured_experiments} 条已回填` : "汇总暂不可用"}。状态仅用于记录，实际投放需人工执行。</p>
        </div>
        {canEdit ? (
          <form action={`/products/${productId}/ad-experiments/generate`} method="post" data-pending-text="正在生成投放实验…">
            <button type="submit" className="btn-primary"><Megaphone className="h-3.5 w-3.5" aria-hidden="true" />生成实验</button>
          </form>
        ) : null}
      </div>
      {dashboard && dashboard.total_experiments > 0 ? (
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <InsightMetric label="执行中" value={formatInteger(dashboard.active_experiments)} />
          <InsightMetric label="总花费" value={formatMoney(dashboard.total_spend)} />
          <InsightMetric label="总成交额" value={formatMoney(dashboard.total_revenue)} />
          <InsightMetric label="整体 ROI" value={formatDecimal(dashboard.overall_roi)} />
        </div>
      ) : null}
      {experiments.length === 0 ? (
        <p className="mt-4 rounded-md border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500">还没有实验计划。先用现有素材和链接生成一条小预算测试单。</p>
      ) : (
        <div className="mt-4 divide-y divide-slate-200">
          {experiments.map((experiment) => {
            const row = results.get(experiment.id);
            return (
              <article key={experiment.id} id={`experiment-${experiment.id}`} className="scroll-mt-48 py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="break-words text-sm font-semibold text-slate-950">{experiment.name}</h3>
                      <span className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-600">{adExperimentStatusLabel(experiment.status)}</span>
                      {dashboard?.best_experiment?.ad_experiment_id === experiment.id ? <span className="rounded-md bg-emerald-50 px-2 py-1 text-xs text-emerald-700">当前优胜</span> : null}
                    </div>
                    <p className="mt-2 text-xs leading-5 text-slate-500">日预算 {formatMoney(experiment.daily_budget)} · {row?.record_count ? `${row.record_count} 条数据 · ${formatDateRange(row.period_start, row.period_end)}` : "待回填数据"}</p>
                  </div>
                  <AdExperimentStatusActions productId={productId} experiment={experiment} canEdit={canEdit} />
                </div>
                {row && row.record_count > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-600">
                    <span>ROI <strong className="text-slate-950">{formatDecimal(row.roi)}</strong></span>
                    <span>CTR {formatPercent(row.ctr)}</span>
                    <span>花费 {formatMoney(row.spend)}</span>
                    <span>成交额 {formatMoney(row.revenue)}</span>
                    <span className="font-medium text-indigo-700">{adExperimentDecisionLabel(row.decision)}</span>
                  </div>
                ) : null}
                <details className="mt-3">
                  <summary className="w-fit cursor-pointer text-xs font-medium text-indigo-700">查看计划与数据</summary>
                  <div className="mt-3 grid gap-3 rounded-md bg-slate-50 p-3">
                    <p className="text-sm leading-6 text-slate-700">{experiment.objective}</p>
                    <div className="grid gap-2 lg:grid-cols-2">
                      <PlanField label="关联素材" value={generatedAssetTitle(assets, experiment.generated_asset_id)} />
                      <PlanField label="承接链接" value={promotionLinkTitle(links, experiment.promotion_link_id)} />
                      <PlanField label="人群" value={experiment.audience ?? "待补充"} />
                      <PlanField label="成功指标" value={experiment.success_metric ?? "待补充"} highlight />
                    </div>
                    {experiment.hypothesis ? <p className="text-sm leading-6 text-slate-600">{experiment.hypothesis}</p> : null}
                    {row && row.record_count > 0 ? (
                      <>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                          <InsightMetric label="曝光" value={formatInteger(row.impressions)} />
                          <InsightMetric label="点击" value={formatInteger(row.clicks)} />
                          <InsightMetric label="成交" value={formatInteger(row.conversions)} />
                          <InsightMetric label="转化率" value={formatPercent(row.conversion_rate)} />
                        </div>
                        <p className="text-xs leading-5 text-slate-600">{row.decision_reason}</p>
                      </>
                    ) : null}
                  </div>
                </details>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** 渲染 AdExperimentStatusActions 组件，集中展示投放实验状态actions所需的数据、状态和操作入口。 */
export function AdExperimentStatusActions({
  productId,
  experiment,
  canEdit,
}: {
  productId: number;
  experiment: AdExperiment;
  canEdit: boolean;
}) {
  const nextStatuses =
    experiment.status === "draft"
      ? [{ status: "active", label: "标记执行中" }]
      : experiment.status === "active"
        ? [
            { status: "paused", label: "标记暂停" },
            { status: "completed", label: "标记完成" },
          ]
        : experiment.status === "paused"
          ? [{ status: "active", label: "恢复执行" }]
          : [];

  if (!canEdit || nextStatuses.length === 0) {
    return null;
  }

  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {nextStatuses.map((item) => (
        <form
          key={item.status}
          action={`/products/${productId}/ad-experiments/${experiment.id}/status`}
          method="post"
        >
          <input type="hidden" name="status" value={item.status} />
          <button
            type="submit"
            className="h-8 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            {item.label}
          </button>
        </form>
      ))}
    </div>
  );
}
