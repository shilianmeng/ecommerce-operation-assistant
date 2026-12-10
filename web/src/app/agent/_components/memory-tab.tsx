import { Brain, DatabaseZap } from "lucide-react";

import { FormDraftKeeper } from "@/components/ui/form-draft-keeper";
import { StructuredView } from "@/components/ui/structured-view";
import type { AgentMemory } from "@/types";

import { EmptyText } from "./shared";

/** 结构化记忆：新增一条确认过的事实，查看当前有效的记忆。 */
export function MemoryTab({ memories, workspaceId, canEdit, restoreDraft }: { memories: AgentMemory[]; workspaceId: number; canEdit: boolean; restoreDraft: boolean }) {
  return (
    <section className="grid gap-6 xl:grid-cols-[360px_1fr]">
      <div className="rounded-md border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-2"><Brain className="h-5 w-5 text-violet-700" aria-hidden="true" /><h2 className="text-lg font-semibold">确认一条长期记忆</h2></div>
        <p className="mt-2 text-sm text-slate-500">只保存你明确确认的事实或偏好，比如品牌语气、价格底线；之后的任务会参考它。</p>
        <FormDraftKeeper storageKey={`agent-memory:${workspaceId}`} restore={restoreDraft}>
        <form action="/agent/memories/create" method="post" className="mt-4 space-y-3">
          <input type="hidden" name="workspace_id" value={workspaceId} />
          <select name="scope_type" className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm"><option value="workspace">工作区</option><option value="store">店铺</option><option value="product">商品</option><option value="user">用户偏好</option></select>
          <input name="scope_id" placeholder="店铺或商品的 ID（范围选工作区时留空）" className="h-10 w-full rounded-md border border-slate-300 px-3 text-sm" />
          <input name="memory_key" required placeholder="记忆名称，例如：品牌语气" className="h-10 w-full rounded-md border border-slate-300 px-3 text-sm" />
          <textarea name="memory_value" required placeholder="已确认的事实或偏好" className="min-h-24 w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
          <button disabled={!canEdit} className="inline-flex h-9 items-center gap-2 rounded-md bg-violet-700 px-3 text-sm font-medium text-white disabled:bg-slate-300"><DatabaseZap className="h-4 w-4" aria-hidden="true" />保存记忆</button>
        </form>
        </FormDraftKeeper>
      </div>
      <div className="rounded-md border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-semibold">有效记忆</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {memories.length === 0 ? <EmptyText text="暂无已确认记忆。" /> : memories.map((memory) => <div key={memory.id} className="rounded-md border border-slate-200 p-4"><div className="flex items-center justify-between gap-3"><p className="font-medium">{memory.memory_key}</p><span className="text-xs text-slate-500">{scopeLabel(memory.scope_type, memory.scope_id)}</span></div><div className="mt-3"><StructuredView value={memory.content} /></div></div>)}
        </div>
      </div>
    </section>
  );
}

/** 记忆的适用范围。 */
function scopeLabel(scopeType: string, scopeId: string | number | null) {
  const names: Record<string, string> = { workspace: "整个工作区", store: "店铺", product: "商品", user: "个人偏好" };
  const name = names[scopeType] ?? scopeType;
  return scopeType === "workspace" || scopeId === null || scopeId === undefined ? name : `${name} #${scopeId}`;
}
