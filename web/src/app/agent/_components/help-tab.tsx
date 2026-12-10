import { ShieldCheck } from "lucide-react";

import { fieldLabel } from "@/lib/field-labels";
import type { AgentCatalog } from "@/types";

/** 帮助：Agent 是怎么工作的（技术说明）。 */
export function HelpTab({ agents }: { agents: AgentCatalog["agents"] }) {
  return (
    <section className="rounded-md border border-slate-200 bg-white p-5">
      <h2 className="text-lg font-semibold">Agent 是怎么工作的（技术说明）</h2>
      <div className="mt-4 flex flex-col gap-6">
        <p className="max-w-3xl text-sm leading-6 text-slate-600">
          由一个协调 Agent 选择受控工作流，八个专业 Agent 在 Harness 约束下协作；业务结果仍回到可编辑工作台。
        </p>
      <div className="rounded-md border border-slate-200 bg-slate-950 p-5 text-white">
        <div className="flex items-center gap-2 text-sm font-medium text-cyan-300">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Harness 边界
        </div>
        <h2 className="mt-3 text-xl font-semibold">不是把多个 Prompt 串在一起</h2>
        <div className="mt-5 grid gap-3 text-sm text-slate-300 sm:grid-cols-2">
          {[
            ["身份与租户", "Workspace 强隔离"],
            ["工具策略", "Agent allowlist + 风险分级"],
            ["可靠执行", "Celery + Outbox + 幂等"],
            ["状态恢复", "PostgreSQL Checkpoint"],
            ["人工协作", "R2/R3 数据库审批"],
            ["质量闭环", "事件、评测和版本追踪"],
          ].map(([title, detail]) => (
            <div key={title} className="rounded-md border border-slate-700 bg-slate-900 p-3">
              <p className="font-medium text-white">{title}</p>
              <p className="mt-1 text-xs text-slate-400">{detail}</p>
            </div>
          ))}
        </div>
      </div>
        <div>
      <h2 className="text-lg font-semibold">内部专业 Agent 目录</h2>
      <p className="mt-1 text-sm text-slate-500">用户只与顶层 Agent 交互；专业 Agent 的版本和工具白名单可审计。</p>
      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {agents.map((agent) => <div key={agent.key} className="rounded-md border border-slate-200 p-4"><p className="font-medium">{fieldLabel(agent.key)}</p><p className="mt-1 text-xs text-cyan-700">v{agent.version}</p><p className="mt-3 text-sm leading-5 text-slate-500">{agent.description}</p><p className="mt-3 text-xs text-slate-400">{agent.tools.length} 个允许工具</p></div>)}
      </div>
        </div>
      </div>
    </section>
  );
}
