import { ArrowRight, Bot, CheckCircle2, ChevronRight, ListChecks } from "lucide-react";
import Link from "next/link";

export type StageWorkflowStep = {
  key: string;
  title: string;
  href: string;
  done: boolean;
  hint: string;
};

/**
 * 五个阶段只是分组，不是强制流程：每个阶段下仍是原来的 ?tab= 页签，旧链接不用改。
 * 阶段完成状态 = 该阶段对应的原工作流步骤（buildProductWorkflowSteps）全部完成，不新增判断规则。
 */
const activeEntryClass =
  "inline-flex h-9 items-center justify-center gap-2 rounded-md border border-indigo-300 bg-indigo-50 px-3 text-sm font-medium text-indigo-700";

const productStages = [
  { key: "basic", label: "基础", tabs: [{ key: "overview", label: "商品&竞品" }], steps: ["profile", "competitor"] },
  { key: "analysis", label: "分析", tabs: [{ key: "diagnosis", label: "诊断" }], steps: ["diagnosis"] },
  {
    key: "content",
    label: "内容",
    tabs: [
      { key: "main-images", label: "主图" },
      { key: "video", label: "视频" },
      { key: "assets", label: "素材库" },
    ],
    steps: ["content"],
  },
  {
    key: "ads",
    label: "投放",
    tabs: [
      { key: "ads", label: "投放" },
      { key: "links", label: "链接" },
    ],
    steps: ["ads"],
  },
  { key: "review", label: "复盘", tabs: [{ key: "review", label: "数据&复盘" }], steps: ["performance", "review"] },
] as const;

export function ProductStageHeader({
  productId,
  name,
  meta,
  sellingPoints,
  activeTab,
  steps,
  activeJobCount,
}: {
  productId: number;
  name: string;
  meta: string;
  sellingPoints: string[];
  activeTab: string;
  steps: StageWorkflowStep[];
  activeJobCount: number;
}) {
  const nextStep = steps.find((step) => !step.done) ?? null;
  const activeStage = productStages.find((stage) => stage.tabs.some((tab) => tab.key === activeTab)) ?? null;
  const stepByKey = new Map(steps.map((step) => [step.key, step]));
  const tabHref = (tab: string) => `/products/${productId}?tab=${tab}`;

  return (
    <>
      {/* 商品名和操作按钮随页面滚走，只有阶段导航吸顶，长表单能用的屏幕更多。 */}
      <header className="bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 lg:px-6">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <nav className="flex items-center gap-1 text-xs text-slate-500" aria-label="位置">
                <Link href="/products" className="hover:text-slate-900">
                  商品
                </Link>
                <ChevronRight className="h-3 w-3" aria-hidden="true" />
                <span className="truncate">{meta}</span>
              </nav>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <h1 className="truncate text-lg font-semibold text-slate-950">{name}</h1>
                {sellingPoints.length === 0 ? (
                  <span className="rounded bg-amber-50 px-2 py-0.5 text-xs text-amber-800">暂无卖点</span>
                ) : (
                  <>
                    {sellingPoints.slice(0, 3).map((point) => (
                      <span key={point} className="rounded bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700">
                        {point}
                      </span>
                    ))}
                    {sellingPoints.length > 3 ? <span className="text-xs text-slate-500">+{sellingPoints.length - 3}</span> : null}
                  </>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={tabHref("agent")}
                className={activeTab === "agent" ? activeEntryClass : "btn-secondary"}
              >
                <Bot className="h-4 w-4" aria-hidden="true" />
                运营 Agent
              </Link>
              <Link
                href={tabHref("jobs")}
                className={activeTab === "jobs" ? activeEntryClass : "btn-secondary"}
              >
                <ListChecks className="h-4 w-4" aria-hidden="true" />
                任务
                {activeJobCount > 0 ? <span className="rounded bg-sky-100 px-1.5 text-xs text-sky-700">进行中 {activeJobCount}</span> : null}
              </Link>
              {nextStep ? (
                <Link href={nextStep.href} className="btn-primary" title={nextStep.hint}>
                  下一步：{nextStep.title}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <Link href={tabHref("review")} className="btn-primary">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  已跑通，查看复盘
                </Link>
              )}
            </div>
          </div>
        </div>
      </header>
      <div className="sticky top-14 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col px-4 lg:px-6">
          <nav className="-mb-px flex gap-1 overflow-x-auto" aria-label="运营阶段">
            {productStages.map((stage, index) => {
              const done = stage.steps.every((key) => stepByKey.get(key)?.done);
              const isActive = activeStage?.key === stage.key;
              return (
                <Link
                  key={stage.key}
                  href={tabHref(stage.tabs[0].key)}
                  className={`inline-flex h-10 shrink-0 items-center gap-2 border-b-2 px-3 text-sm transition ${
                    isActive ? "border-indigo-600 font-semibold text-indigo-700" : "border-transparent text-slate-600 hover:text-slate-950"
                  }`}
                >
                  <span
                    className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-xs ${
                      done ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"
                    }`}
                    aria-hidden="true"
                  >
                    {done ? "✓" : index + 1}
                  </span>
                  {stage.label}
                  <span className={`text-xs font-normal ${done ? "text-emerald-700" : "text-slate-400"}`}>{done ? "已完成" : "待处理"}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {activeStage ? (
          <div className="border-t border-slate-100 bg-slate-50/80">
            <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-2 sm:flex-row sm:items-center sm:justify-between lg:px-6">
              {activeStage.tabs.length > 1 ? (
                <div className="flex gap-1">
                  {activeStage.tabs.map((tab) => (
                    <Link
                      key={tab.key}
                      href={tabHref(tab.key)}
                      className={`rounded-md px-3 py-1 text-sm ${
                        tab.key === activeTab ? "bg-white font-medium text-slate-950 shadow-sm ring-1 ring-slate-200" : "text-slate-600 hover:text-slate-950"
                      }`}
                    >
                      {tab.label}
                    </Link>
                  ))}
                </div>
              ) : (
                <span className="text-sm font-medium text-slate-700">{activeStage.tabs[0].label}</span>
              )}
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                {activeStage.steps.map((key) => {
                  const step = stepByKey.get(key);
                  if (!step) return null;
                  return (
                    <span key={key} className={step.done ? "text-emerald-700" : "text-amber-800"}>
                      {step.done ? "✓ " : "· "}
                      {step.title}：{step.hint}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </>
  );
}
