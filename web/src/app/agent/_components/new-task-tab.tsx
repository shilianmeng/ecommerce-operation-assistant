import { ArrowRight, Play, ShieldCheck, Sparkles } from "lucide-react";

import { FormDraftKeeper } from "@/components/ui/form-draft-keeper";
import { WorkflowContextSelectors } from "@/components/workflow-context-selectors";
import type { AgentCatalog } from "@/types";

import { RiskBadge } from "./shared";

type StoreOption = { id: number; name: string };
type ProductOption = StoreOption & { store_id: number | null };

/** 发起任务：用一句话描述目标，或者直接选一个现成的任务模板。 */
export function NewTaskTab({ workflows, products, stores, workspaceId, canEdit, restoreDraft }: {
  workflows: AgentCatalog["workflows"];
  products: ProductOption[];
  stores: StoreOption[];
  workspaceId: number;
  canEdit: boolean;
  /** 上次提交失败跳回来时，把填过的目标放回去。 */
  restoreDraft: boolean;
}) {
  return (
    <div className="grid gap-6">
      <section>
        <div className="rounded-md border border-slate-200 bg-white p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold">告诉协调 Agent 你的目标</h2>
              <p className="mt-1 text-sm text-slate-500">用一句话描述想做的事，系统会匹配到对应的运营流程；会改动正式数据的步骤，会先交给你审批。</p>
            </div>
            <ShieldCheck className="h-6 w-6 text-cyan-700" aria-hidden="true" />
          </div>
          <FormDraftKeeper storageKey={`agent-goal:${workspaceId}`} restore={restoreDraft}>
          <form action="/agent/tasks/create" method="post" className="mt-5 space-y-4">
            <input type="hidden" name="workspace_id" value={workspaceId} />
            <textarea
              name="intent"
              required
              disabled={!canEdit}
              placeholder="例如：检查这款商品近期的库存和经营风险，并给出下一步建议"
              className="min-h-28 w-full rounded-md border border-slate-300 bg-white px-3 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100"
            />
            <WorkflowContextSelectors optional requiredContext={[]} products={products} stores={stores} disabled={!canEdit} />
            <button type="submit" disabled={!canEdit} className="inline-flex h-10 items-center gap-2 rounded-md bg-indigo-600 px-4 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              提交目标
            </button>
          </form>
          </FormDraftKeeper>
        </div>
      </section>

      <section className="rounded-md border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">任务模板</h2>
            <p className="mt-1 text-sm text-slate-500">系统目前支持的运营流程，按流程需要选好商品或店铺就能直接启动。</p>
          </div>
          <span className="text-xs text-slate-500">{workflows.length} 个已启用</span>
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {workflows.map((workflow) => (
            <form key={workflow.key} action="/agent/tasks/create" method="post" className="flex flex-col rounded-md border border-slate-200 p-4 hover:border-cyan-300">
              <input type="hidden" name="workspace_id" value={workspaceId} />
              <input type="hidden" name="workflow_key" value={workflow.key} />
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-md bg-cyan-50 text-cyan-700"><Play className="h-4 w-4" aria-hidden="true" /></div>
                <RiskBadge level={workflow.default_risk_level} />
              </div>
              <h3 className="mt-4 font-semibold">{workflow.title}</h3>
              <p className="mt-2 min-h-10 text-sm leading-5 text-slate-500">{workflow.description}</p>
              <div className="mt-3 flex-1"><WorkflowContextSelectors requiredContext={workflow.required_context_any} products={products} stores={stores} disabled={!canEdit} /></div>
              <button type="submit" disabled={!canEdit} className="mt-4 inline-flex h-9 items-center justify-center gap-2 rounded-md border border-slate-200 px-3 text-sm font-medium hover:bg-slate-50 disabled:text-slate-400">
                启动工作流 <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          ))}
        </div>
      </section>
    </div>
  );
}
