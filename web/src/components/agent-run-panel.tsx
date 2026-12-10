"use client";

import {
  Bot,
  CheckCircle2,
  CircleAlert,
  Clock3,
  FileCheck2,
  LoaderCircle,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserCheck,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { parseApiDate } from "@/lib/api-date";
import type {
  AgentCreativePlanDraft,
  AgentDiagnosisDraft,
  AgentDraftOutput,
  AgentRun,
  AgentRunStatus,
} from "@/types";

type AgentRunPanelProps = {
  productId: number;
  initialRuns: AgentRun[];
  canEdit: boolean;
};

const activeStatuses: AgentRunStatus[] = ["queued", "running", "awaiting_review", "resume_queued"];

const specialistSteps = [
  { key: "product_context_agent", label: "商品上下文", icon: Bot },
  { key: "diagnosis_agent", label: "运营诊断", icon: Sparkles },
  { key: "creative_strategy_agent", label: "创意策略", icon: FileCheck2 },
  { key: "quality_review_agent", label: "质量审核", icon: ShieldCheck },
] as const;

type DiagnosisTextKey = "positioning" | "price_band";
type DiagnosisListKey = "audience_insights" | "pain_points" | "selling_point_analysis" | "risks" | "recommendations";
type PlanTextKey =
  | "title"
  | "angle"
  | "layout"
  | "headline"
  | "sub_headline"
  | "visual_focus"
  | "suitable_audience"
  | "image_prompt";

/** 审核表单的编辑态：数组字段按“每行一条”存成文本，提交时再拆回数组。 */
type DiagnosisForm = Record<DiagnosisTextKey | DiagnosisListKey, string>;
type PlanForm = Record<PlanTextKey | "proof_points", string> & { key: string; original: AgentCreativePlanDraft };
type DraftForm = {
  original: AgentDiagnosisDraft;
  diagnosis: DiagnosisForm;
  plans: PlanForm[];
  baseline: string;
};

const diagnosisTextFields: { key: DiagnosisTextKey; label: string }[] = [
  { key: "positioning", label: "定位" },
  { key: "price_band", label: "价格带" },
];

const diagnosisListFields: { key: DiagnosisListKey; label: string }[] = [
  { key: "audience_insights", label: "人群洞察" },
  { key: "pain_points", label: "用户痛点" },
  { key: "selling_point_analysis", label: "卖点分析" },
  { key: "risks", label: "风险" },
  { key: "recommendations", label: "下一步建议" },
];

const planTextFields: { key: Exclude<PlanTextKey, "title">; label: string; rows: number }[] = [
  { key: "angle", label: "测试角度", rows: 1 },
  { key: "headline", label: "主标题", rows: 1 },
  { key: "sub_headline", label: "副标题", rows: 2 },
  { key: "visual_focus", label: "视觉重点", rows: 1 },
  { key: "layout", label: "版式", rows: 2 },
  { key: "suitable_audience", label: "适合人群", rows: 1 },
  { key: "image_prompt", label: "生图提示词", rows: 2 },
];

const MIN_PLANS = 3;

/** 渲染 AgentRunPanel 组件，集中展示Agent运行面板所需的数据、状态和操作入口。 */
export function AgentRunPanel({ productId, initialRuns, canEdit }: AgentRunPanelProps) {
  const [runs, setRuns] = useState(initialRuns);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reviewNote, setReviewNote] = useState("");
  const latestRun = runs[0] ?? null;
  const [draftForm, setDraftForm] = useState<DraftForm | null>(() => toDraftForm(latestRun));
  const latestRunId = latestRun?.id;
  const latestRunStatus = latestRun?.status;

  useEffect(() => {
    if (!latestRunId || !latestRunStatus || !["queued", "running", "resume_queued"].includes(latestRunStatus)) {
      return;
    }
    const timer = window.setInterval(async () => {
      try {
        const response = await fetch(`/agent-runs/${latestRunId}`, { cache: "no-store" });
        if (!response.ok) return;
        const updated = (await response.json()) as AgentRun;
        setRuns((current) => [updated, ...current.filter((item) => item.id !== updated.id)]);
        if (updated.status === "awaiting_review") {
          setDraftForm(toDraftForm(updated));
        }
      } catch {
        // 短时轮询失败不打断用户操作，下一轮继续读取 Celery 运行状态。
      }
    }, 2000);
    return () => window.clearInterval(timer);
  }, [latestRunId, latestRunStatus]);

  const hasActiveRun = latestRun ? activeStatuses.includes(latestRun.status) : false;
  const latestEvents = useMemo(
    () => [...(latestRun?.events ?? [])].sort((a, b) => b.id - a.id).slice(0, 12),
    [latestRun?.events],
  );
  const draftChanged = useMemo(
    () => (draftForm ? JSON.stringify(fromDraftForm(draftForm)) !== draftForm.baseline : false),
    [draftForm],
  );
  const ruleGeneratedParts = draftForm
    ? [
        draftForm.original.source === "rules" ? "运营诊断" : null,
        draftForm.plans.some((plan) => plan.original.source === "rules") ? "创意方向" : null,
      ].filter((part): part is string => part !== null)
    : [];

  /** 修改诊断里的一个字段。 */
  function updateDiagnosis(key: DiagnosisTextKey | DiagnosisListKey, value: string) {
    setDraftForm((current) => (current ? { ...current, diagnosis: { ...current.diagnosis, [key]: value } } : current));
  }

  /** 修改某个创意方向的一个字段。 */
  function updatePlan(planKey: string, field: PlanTextKey | "proof_points", value: string) {
    setDraftForm((current) =>
      current
        ? { ...current, plans: current.plans.map((plan) => (plan.key === planKey ? { ...plan, [field]: value } : plan)) }
        : current,
    );
  }

  /** 移除一个创意方向，至少保留三个。 */
  function removePlan(planKey: string) {
    setDraftForm((current) =>
      current && current.plans.length > MIN_PLANS
        ? { ...current, plans: current.plans.filter((plan) => plan.key !== planKey) }
        : current,
    );
  }

  /** 处理启动运行交互，维护必要状态并把副作用交给受控路由或后端 API。 */
  async function startRun() {
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch(`/products/${productId}/agent-runs`, { method: "POST" });
      const run = await readResponse(response);
      setRuns((current) => [run, ...current.filter((item) => item.id !== run.id)]);
      setDraftForm(toDraftForm(run));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "启动 Agent 失败");
    } finally {
      setSubmitting(false);
    }
  }

  /** 处理提交复盘交互，维护必要状态并把副作用交给受控路由或后端 API。 */
  async function submitReview(decision: "approve" | "reject") {
    if (!latestRun) return;
    setSubmitting(true);
    setError(null);
    try {
      // 有修改就按“编辑后通过”提交，没修改就是“直接通过”，审核人不用自己区分。
      let finalDecision: "approve" | "edit_and_approve" | "reject" = decision;
      let editedOutput: AgentDraftOutput | undefined;
      if (decision === "approve" && draftForm && draftChanged) {
        editedOutput = fromDraftForm(draftForm);
        const problem = validateDraft(editedOutput);
        if (problem) throw new Error(problem);
        finalDecision = "edit_and_approve";
      }
      const response = await fetch(`/agent-runs/${latestRun.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision: finalDecision,
          note: reviewNote.trim() || null,
          ...(editedOutput ? { edited_output: editedOutput } : {}),
        }),
      });
      const run = await readResponse(response);
      setRuns((current) => [run, ...current.filter((item) => item.id !== run.id)]);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "提交审核失败");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="grid gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(340px,0.55fr)]">
      <div className="grid gap-6">
        <div className="rounded-md border border-slate-200 bg-white p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="flex items-center gap-2 text-emerald-700">
                <Bot className="h-5 w-5" aria-hidden="true" />
                <span className="text-sm font-semibold">商品运营 Agent</span>
              </div>
              <h2 className="mt-2 text-xl font-semibold text-slate-950">从商品信息到可审核运营方案</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                内部专家按固定流程协作，质量不达标最多返修一次；最终结果只有人工确认后才写入诊断和创意方案。
              </p>
            </div>
            <button
              type="button"
              onClick={startRun}
              disabled={!canEdit || submitting || hasActiveRun}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {submitting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              {hasActiveRun ? "运行进行中" : "启动运营 Agent"}
            </button>
          </div>
          {error ? (
            <div className="mt-4 flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
              {error}
            </div>
          ) : null}
        </div>

        {latestRun ? (
          <>
            <div className="rounded-md border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Run #{latestRun.id} · v{latestRun.workflow_version}
                  </p>
                  <h3 className="mt-1 text-lg font-semibold">专家协作进度</h3>
                </div>
                <RunStatusBadge status={latestRun.status} />
              </div>
              <div className="mt-5 grid gap-3 md:grid-cols-4">
                {specialistSteps.map((step) => {
                  const state = specialistState(latestRun, step.key);
                  const Icon = step.icon;
                  return (
                    <div key={step.key} className="rounded-md border border-slate-200 p-4">
                      <div className="flex items-center justify-between">
                        <Icon className="h-5 w-5 text-slate-600" aria-hidden="true" />
                        <StepStateIcon state={state} />
                      </div>
                      <p className="mt-3 text-sm font-semibold text-slate-900">{step.label}</p>
                      <p className="mt-1 text-xs text-slate-500">{stepStateLabel(state)}</p>
                    </div>
                  );
                })}
              </div>
              <div className="mt-5 flex flex-wrap gap-4 text-xs text-slate-500">
                <span>返修 {latestRun.revision_count}/{latestRun.max_revisions}</span>
                <span>模型调用 {numberValue(latestRun.usage.calls)} 次</span>
                <span>Token {numberValue(latestRun.usage.total_tokens)}</span>
              </div>
            </div>

            <QualityPanel run={latestRun} />
            {latestRun.status === "awaiting_review" ? (
              <div className="rounded-md border border-amber-200 bg-amber-50 p-6">
                <div className="flex items-center gap-2 text-amber-800">
                  <UserCheck className="h-5 w-5" />
                  <h3 className="text-lg font-semibold">等待人工审核</h3>
                </div>
                <p className="mt-2 text-sm leading-6 text-amber-800/80">
                  下面的诊断和创意方向可以直接修改；有修改时按“编辑后通过”提交，没修改就是直接通过。本步骤不会自动执行投放或资金操作。
                </p>
                {ruleGeneratedParts.length ? (
                  <div className="mt-4 flex items-start gap-2 rounded-md border border-amber-300 bg-white px-4 py-3 text-sm leading-6 text-amber-900">
                    <CircleAlert className="mt-1 h-4 w-4 shrink-0 text-amber-600" />
                    <span>
                      这次的{ruleGeneratedParts.join("和")}是规则模板生成的：模型没有给出可用结果，系统按规则兜底，内容比较笼统。建议重点修改，或驳回后重新运行。
                    </span>
                  </div>
                ) : null}
                {draftForm ? (
                  <div className="mt-5 grid gap-5">
                    <section className="rounded-md border border-amber-100 bg-white p-5">
                      <div className="flex items-center justify-between gap-3">
                        <h4 className="font-semibold text-slate-900">运营诊断</h4>
                        <SourceBadge source={draftForm.original.source} />
                      </div>
                      <div className="mt-4 grid gap-4">
                        {diagnosisTextFields.map((field) => (
                          <FieldBlock
                            key={field.key}
                            id={`diagnosis-${field.key}`}
                            label={field.label}
                            value={draftForm.diagnosis[field.key]}
                            rows={2}
                            disabled={!canEdit}
                            onChange={(value) => updateDiagnosis(field.key, value)}
                          />
                        ))}
                        <div className="grid gap-4 md:grid-cols-2">
                          {diagnosisListFields.map((field) => (
                            <FieldBlock
                              key={field.key}
                              id={`diagnosis-${field.key}`}
                              label={field.label}
                              hint="每行一条"
                              value={draftForm.diagnosis[field.key]}
                              rows={listRows(draftForm.diagnosis[field.key])}
                              disabled={!canEdit}
                              onChange={(value) => updateDiagnosis(field.key, value)}
                            />
                          ))}
                        </div>
                      </div>
                    </section>

                    <section className="rounded-md border border-amber-100 bg-white p-5">
                      <div className="flex items-center justify-between gap-3">
                        <h4 className="font-semibold text-slate-900">创意方向（{draftForm.plans.length} 个）</h4>
                        <span className="text-xs text-slate-400">至少保留 {MIN_PLANS} 个</span>
                      </div>
                      <div className="mt-4 grid gap-4 lg:grid-cols-2">
                        {draftForm.plans.map((plan, index) => (
                          <article key={plan.key} className="rounded-md border border-slate-200 p-4">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-slate-400">方向 {index + 1}</span>
                              <SourceBadge source={plan.original.source} />
                              {draftForm.plans.length > MIN_PLANS && canEdit ? (
                                <button
                                  type="button"
                                  onClick={() => removePlan(plan.key)}
                                  className="ml-auto text-xs text-slate-400 hover:text-rose-600"
                                >
                                  移除
                                </button>
                              ) : null}
                            </div>
                            <input
                              aria-label={`方向 ${index + 1} 名称`}
                              value={plan.title}
                              disabled={!canEdit}
                              onChange={(event) => updatePlan(plan.key, "title", event.target.value)}
                              className="mt-2 w-full border-b border-slate-200 bg-transparent pb-1 text-base font-semibold text-slate-900 outline-none focus:border-amber-500"
                            />
                            <div className="mt-3 grid gap-3">
                              {planTextFields.map((field) => (
                                <FieldBlock
                                  key={field.key}
                                  id={`${plan.key}-${field.key}`}
                                  label={field.label}
                                  value={plan[field.key]}
                                  rows={field.rows}
                                  disabled={!canEdit}
                                  onChange={(value) => updatePlan(plan.key, field.key, value)}
                                />
                              ))}
                              <FieldBlock
                                id={`${plan.key}-proof_points`}
                                label="证明点"
                                hint="每行一条"
                                value={plan.proof_points}
                                rows={listRows(plan.proof_points)}
                                disabled={!canEdit}
                                onChange={(value) => updatePlan(plan.key, "proof_points", value)}
                              />
                            </div>
                          </article>
                        ))}
                      </div>
                    </section>
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-amber-800/80">草稿内容不完整，只能直接通过或驳回。</p>
                )}
                <label className="mt-4 block text-sm font-medium text-slate-700" htmlFor="agent-review-note">
                  审核备注
                </label>
                <input
                  id="agent-review-note"
                  value={reviewNote}
                  onChange={(event) => setReviewNote(event.target.value)}
                  className="mt-2 w-full rounded-md border border-amber-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500"
                  placeholder="可选：记录修改原因或驳回原因"
                />
                <div className="mt-4 flex flex-wrap gap-3">
                  <ReviewButton disabled={submitting || !canEdit} onClick={() => submitReview("approve")}>
                    {draftChanged ? "保存修改并通过" : "直接通过"}
                  </ReviewButton>
                  {draftChanged ? (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => setDraftForm(toDraftForm(latestRun))}
                      className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                    >
                      撤销修改
                    </button>
                  ) : null}
                  <button
                    type="button"
                    disabled={submitting || !canEdit}
                    onClick={() => submitReview("reject")}
                    className="rounded-md border border-rose-300 bg-white px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                  >
                    驳回
                  </button>
                </div>
              </div>
            ) : null}
          </>
        ) : (
          <div className="rounded-md border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <Bot className="mx-auto h-9 w-9 text-slate-300" />
            <p className="mt-4 font-medium text-slate-700">还没有 Agent 运行记录</p>
            <p className="mt-1 text-sm text-slate-500">启动后将显示专家协作、质量检查和人工审批过程。</p>
          </div>
        )}
      </div>

      <aside className="grid content-start gap-6">
        <div className="rounded-md border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2">
            <Clock3 className="h-4 w-4 text-slate-500" />
            <h3 className="font-semibold">运行轨迹</h3>
          </div>
          <div className="mt-4 grid gap-3">
            {latestEvents.length ? (
              latestEvents.map((event) => (
                <div key={event.id} className="border-l-2 border-slate-200 pl-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-medium text-slate-800">{eventLabel(event.event_type)}</p>
                    <span className="text-[11px] text-slate-400">{formatTime(event.created_at)}</span>
                  </div>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    {event.message ?? agentLabel(event.agent_name)}
                  </p>
                  {event.metrics.latency_ms ? (
                    <p className="mt-1 text-[11px] text-slate-400">耗时 {String(event.metrics.latency_ms)} ms</p>
                  ) : null}
                </div>
              ))
            ) : (
              <p className="py-8 text-center text-sm text-slate-400">暂无运行事件</p>
            )}
          </div>
        </div>

        <div className="rounded-md border border-slate-200 bg-white p-5">
          <h3 className="font-semibold">最近运行</h3>
          <div className="mt-4 grid gap-2">
            {runs.slice(0, 5).map((run) => (
              <div key={run.id} className="flex items-center justify-between rounded-md bg-slate-50 px-3 py-2.5">
                <div>
                  <p className="text-sm font-medium">Run #{run.id}</p>
                  <p className="mt-0.5 text-xs text-slate-400">{formatTime(run.created_at)}</p>
                </div>
                <RunStatusBadge status={run.status} compact />
              </div>
            ))}
            {!runs.length ? <p className="py-6 text-center text-sm text-slate-400">暂无记录</p> : null}
          </div>
        </div>
      </aside>
    </section>
  );
}

/** 渲染 QualityPanel 组件，集中展示quality面板所需的数据、状态和操作入口。 */
function QualityPanel({ run }: { run: AgentRun }) {
  const report = run.quality_report;
  if (typeof report.score !== "number") return null;
  return (
    <div className="rounded-md border border-slate-200 bg-white p-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-emerald-700" />
          <h3 className="text-lg font-semibold">质量审核</h3>
        </div>
        <span className={`text-lg font-semibold ${report.passed ? "text-emerald-700" : "text-amber-700"}`}>
          {report.score} 分
        </span>
      </div>
      <div className="mt-4 grid gap-2">
        {(report.issues ?? []).length ? (
          report.issues?.map((issue) => (
            <div key={`${issue.code}-${issue.field}`} className="flex items-start gap-2 rounded-md bg-slate-50 px-3 py-2 text-sm">
              {issue.severity === "error" ? (
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              ) : (
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              )}
              <span className="text-slate-600">{issue.message}</span>
            </div>
          ))
        ) : (
          <p className="flex items-center gap-2 text-sm text-emerald-700">
            <CheckCircle2 className="h-4 w-4" /> 结构、差异性与合规规则检查通过
          </p>
        )}
      </div>
    </div>
  );
}

/** 渲染 RunStatusBadge 组件，集中展示运行状态状态徽标所需的数据、状态和操作入口。 */
function RunStatusBadge({ status, compact = false }: { status: AgentRunStatus; compact?: boolean }) {
  const labels: Record<AgentRunStatus, string> = {
    queued: "排队中",
    running: "执行中",
    awaiting_review: "待审核",
    resume_queued: "恢复排队",
    completed: "已完成",
    rejected: "已驳回",
    failed: "失败",
    cancelled: "已取消",
  };
  const color =
    status === "completed"
      ? "bg-emerald-50 text-emerald-700"
      : status === "failed" || status === "rejected"
        ? "bg-rose-50 text-rose-700"
        : status === "awaiting_review"
          ? "bg-amber-50 text-amber-700"
          : "bg-sky-50 text-sky-700";
  return <span className={`rounded-md px-2.5 py-1 ${compact ? "text-[11px]" : "text-xs"} font-semibold ${color}`}>{labels[status]}</span>;
}

/** 渲染 StepStateIcon 组件，集中展示stepstateicon所需的数据、状态和操作入口。 */
function StepStateIcon({ state }: { state: "pending" | "running" | "completed" | "failed" }) {
  if (state === "completed") return <CheckCircle2 className="h-4 w-4 text-emerald-600" />;
  if (state === "failed") return <XCircle className="h-4 w-4 text-rose-600" />;
  if (state === "running") return <RefreshCw className="h-4 w-4 animate-spin text-sky-600" />;
  return <Clock3 className="h-4 w-4 text-slate-300" />;
}

/** specialiststate，封装当前页面重复使用的转换或展示规则，并统一处理空值边界。 */
function specialistState(run: AgentRun, agentName: string) {
  if (run.events.some((event) => event.agent_name === agentName && event.status === "failed")) return "failed" as const;
  if (run.current_agent === agentName && run.status === "running") return "running" as const;
  if (run.events.some((event) => event.agent_name === agentName && event.event_type === "agent_step_completed")) return "completed" as const;
  return "pending" as const;
}

/** 把stepstate状态映射为中文显示文本，保持页面口径一致。 */
function stepStateLabel(state: "pending" | "running" | "completed" | "failed") {
  return { pending: "等待执行", running: "正在处理", completed: "已完成", failed: "执行失败" }[state];
}

/** 把运行草稿转成审核表单；草稿不完整时返回 null。 */
function toDraftForm(run: AgentRun | null): DraftForm | null {
  const draft = run?.draft_output;
  if (!run || !draft?.diagnosis || !Array.isArray(draft.creative_plans)) return null;
  const diagnosis = draft.diagnosis;
  const form: Omit<DraftForm, "baseline"> = {
    original: diagnosis,
    diagnosis: {
      positioning: textValue(diagnosis.positioning),
      price_band: textValue(diagnosis.price_band),
      audience_insights: joinLines(diagnosis.audience_insights),
      pain_points: joinLines(diagnosis.pain_points),
      selling_point_analysis: joinLines(diagnosis.selling_point_analysis),
      risks: joinLines(diagnosis.risks),
      recommendations: joinLines(diagnosis.recommendations),
    },
    plans: draft.creative_plans.map((plan, index) => ({
      key: `${run.id}-${index}`,
      original: plan,
      title: textValue(plan.title),
      angle: textValue(plan.angle),
      layout: textValue(plan.layout),
      headline: textValue(plan.headline),
      sub_headline: textValue(plan.sub_headline),
      visual_focus: textValue(plan.visual_focus),
      suitable_audience: textValue(plan.suitable_audience),
      image_prompt: textValue(plan.image_prompt),
      proof_points: joinLines(plan.proof_points),
    })),
  };
  // 记下未修改时的提交内容，用来判断审核人是否改过。
  return { ...form, baseline: JSON.stringify(fromDraftForm({ ...form, baseline: "" })) };
}

/** 把审核表单还原成后端要求的草稿结构，来源和 provenance 沿用原稿。 */
function fromDraftForm(form: DraftForm): AgentDraftOutput {
  return {
    diagnosis: {
      ...form.original,
      positioning: form.diagnosis.positioning.trim(),
      price_band: form.diagnosis.price_band.trim(),
      audience_insights: splitLines(form.diagnosis.audience_insights),
      pain_points: splitLines(form.diagnosis.pain_points),
      selling_point_analysis: splitLines(form.diagnosis.selling_point_analysis),
      risks: splitLines(form.diagnosis.risks),
      recommendations: splitLines(form.diagnosis.recommendations),
    },
    creative_plans: form.plans.map((plan) => ({
      ...plan.original,
      title: plan.title.trim(),
      angle: plan.angle.trim(),
      layout: plan.layout.trim(),
      headline: plan.headline.trim(),
      sub_headline: plan.sub_headline.trim(),
      visual_focus: plan.visual_focus.trim(),
      suitable_audience: plan.suitable_audience.trim(),
      image_prompt: plan.image_prompt.trim(),
      proof_points: splitLines(plan.proof_points),
    })),
  };
}

/** 提交前检查必填项，返回给审核人看的中文提示。 */
function validateDraft(output: AgentDraftOutput): string | null {
  if (output.creative_plans.length < MIN_PLANS) return `至少保留 ${MIN_PLANS} 个创意方向`;
  const missing: string[] = [];
  for (const field of diagnosisTextFields) {
    if (!output.diagnosis[field.key]) missing.push(`诊断·${field.label}`);
  }
  output.creative_plans.forEach((plan, index) => {
    if (!plan.title) missing.push(`方向 ${index + 1}·名称`);
    for (const field of planTextFields) {
      if (!plan[field.key]) missing.push(`方向 ${index + 1}·${field.label}`);
    }
  });
  if (!missing.length) return null;
  return `这些内容不能为空：${missing.slice(0, 6).join("、")}${missing.length > 6 ? " 等" : ""}`;
}

/** 文本字段的安全取值。 */
function textValue(value: unknown) {
  return typeof value === "string" ? value : "";
}

/** 数组字段转成“每行一条”的文本。 */
function joinLines(value: unknown) {
  if (typeof value === "string") return value;
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string").join("\n") : "";
}

/** “每行一条”的文本拆回数组，去掉空行。 */
function splitLines(value: string) {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

/** 列表输入框的行数随条数增长。 */
function listRows(value: string) {
  return Math.min(8, Math.max(3, value.split("\n").length + 1));
}

/** 渲染带标签的多行输入框。 */
function FieldBlock({
  id,
  label,
  hint,
  value,
  rows,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  hint?: string;
  value: string;
  rows: number;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="flex items-baseline justify-between gap-2 text-sm font-medium text-slate-700">
        {label}
        {hint ? <span className="text-xs font-normal text-slate-400">{hint}</span> : null}
      </label>
      <textarea
        id={id}
        value={value}
        rows={rows}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 w-full resize-y rounded-md border border-slate-200 bg-white px-3 py-2 text-sm leading-6 text-slate-800 outline-none focus:border-amber-500 disabled:bg-slate-50"
      />
    </div>
  );
}

/** 标出内容来自模型还是规则模板。 */
function SourceBadge({ source }: { source: "llm" | "rules" }) {
  return source === "rules" ? (
    <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">规则生成</span>
  ) : (
    <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">模型生成</span>
  );
}

/** 读取响应，封装当前页面重复使用的转换或展示规则，并统一处理空值边界。 */
async function readResponse(response: Response): Promise<AgentRun> {
  const payload = (await response.json()) as AgentRun & { detail?: string };
  if (!response.ok) throw new Error(payload.detail ?? `请求失败（${response.status}）`);
  return payload;
}

/** 渲染 ReviewButton 组件，集中展示复盘按钮所需的数据、状态和操作入口。 */
function ReviewButton({ children, disabled, onClick }: { children: React.ReactNode; disabled: boolean; onClick: () => void }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} className="rounded-md bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-50">
      {children}
    </button>
  );
}

/** 数值值，把不可信表单或 JSON 值转换为页面逻辑可安全使用的类型。 */
function numberValue(value: unknown) {
  return typeof value === "number" ? value : 0;
}

/** 把Agent状态映射为中文显示文本，保持页面口径一致。 */
function agentLabel(agentName: string | null) {
  return specialistSteps.find((step) => step.key === agentName)?.label ?? agentName ?? "工作流";
}

/** 把事件状态映射为中文显示文本，保持页面口径一致。 */
function eventLabel(eventType: string) {
  const labels: Record<string, string> = {
    queued: "已进入队列",
    workflow_started: "工作流启动",
    workflow_resumed: "工作流恢复",
    agent_step_started: "专家开始处理",
    agent_step_completed: "专家处理完成",
    agent_step_failed: "专家处理失败",
    revision_requested: "质量返修",
    human_review_requested: "等待人工审核",
    resume_queued: "审核已提交",
    human_review_received: "收到人工决定",
  };
  return labels[eventType] ?? eventType;
}

/** 格式化time，统一空值、本地化和页面展示规则，避免各组件重复格式化。 */
function formatTime(value: string) {
  return new Intl.DateTimeFormat("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).format(parseApiDate(value));
}
