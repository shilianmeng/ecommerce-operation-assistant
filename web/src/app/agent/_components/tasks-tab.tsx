import { ArrowRight, XCircle } from "lucide-react";
import Link from "next/link";

import { StructuredView } from "@/components/ui/structured-view";
import { agentUrl } from "@/lib/agent-url";
import type { AgentApproval, AgentTask } from "@/types";

import { EmptyText, InfoPanel, ListItem, MasterDetail, RiskBadge, StatusBadge, formatDate } from "./shared";

type Named = { id: number; name: string };

/** 任务中心：左边是任务列表，右边看选中任务的范围、进度和结果。 */
export function TasksTab({
  tasks,
  approvals,
  products,
  stores,
  workflowTitles,
  workspaceId,
  selectedId,
  canEdit,
}: {
  tasks: AgentTask[];
  approvals: AgentApproval[];
  products: Named[];
  stores: Named[];
  workflowTitles: Map<string, string>;
  workspaceId: number;
  selectedId?: string;
  canEdit: boolean;
}) {
  if (tasks.length === 0 && !selectedId) return <EmptyText text="还没有任务，去「发起任务」里提交一个目标吧。" />;
  const selected = selectedId ? tasks.find((task) => String(task.id) === selectedId) : tasks[0];
  const pendingApproval = selected ? approvals.find((approval) => approval.task_id === selected.id) : undefined;

  return (
    <MasterDetail
      listLabel="任务列表"
      opened={Boolean(selectedId)}
      backHref={agentUrl({ tab: "tasks", workspaceId })}
      list={
        tasks.length === 0 ? <EmptyText text="还没有任务。" /> : (
          <ul className="grid gap-2">
            {tasks.map((task) => (
              <ListItem key={task.id} href={agentUrl({ tab: "tasks", workspaceId, taskId: task.id })} selected={task.id === selected?.id}>
                <div className="flex items-start justify-between gap-2">
                  <p className="line-clamp-2 min-w-0 break-words text-sm font-medium">#{task.id} {task.title}</p>
                  <StatusBadge status={task.status} />
                </div>
                <p className="mt-1 text-xs text-slate-500">{workflowTitles.get(task.workflow_key) ?? task.workflow_key} · {formatDate(task.created_at)}</p>
              </ListItem>
            ))}
          </ul>
        )
      }
      detail={
        selected ? (
          <section className="rounded-md border border-slate-200 bg-white p-4 lg:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h2 className="break-words text-lg font-semibold">#{selected.id} {selected.title}</h2>
                <p className="mt-1 text-sm text-slate-500">{workflowTitles.get(selected.workflow_key) ?? selected.workflow_key} · {formatDate(selected.created_at)}{selected.finished_at ? ` · ${formatDate(selected.finished_at)} 结束` : ""}</p>
              </div>
              <div className="flex items-center gap-2"><RiskBadge level={selected.risk_level} /><StatusBadge status={selected.status} /></div>
            </div>
            {selected.intent && selected.intent !== selected.title ? <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{selected.intent}</p> : null}
            {pendingApproval ? (
              <Link href={agentUrl({ tab: "approvals", workspaceId, approvalId: pendingApproval.id })} className="mt-4 flex items-center justify-between gap-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900 hover:bg-amber-100">
                这个任务在等你审批，批准后才会继续 <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
            ) : null}
            {selected.error ? <p role="alert" className="mt-4 break-words rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">{selected.error}</p> : null}
            <div className="mt-4 grid gap-4">
              <InfoPanel title="任务范围"><TaskScope scope={selected.context_scope} products={products} stores={stores} /></InfoPanel>
              <InfoPanel title="结果"><StructuredView value={selected.result_summary} emptyText="还没有结果" /></InfoPanel>
            </div>
            {["queued", "running", "awaiting_approval"].includes(selected.status) && canEdit ? (
              <form action={`/agent/tasks/${selected.id}/cancel`} method="post" className="mt-4"><input type="hidden" name="workspace_id" value={workspaceId} /><button className="inline-flex h-9 items-center gap-2 rounded-md border border-rose-200 px-3 text-sm font-medium text-rose-700 hover:bg-rose-50"><XCircle className="h-4 w-4" aria-hidden="true" />取消任务</button></form>
            ) : null}
          </section>
        ) : (
          <EmptyText text="没有找到这个任务，可能已经不在最近的任务里了，请从任务列表里重新选一条。" />
        )
      }
    />
  );
}

/** 任务范围：商品和店铺显示名字并能点进去，其余字段照常展示。 */
function TaskScope({ scope, products, stores }: { scope: Record<string, unknown>; products: Named[]; stores: Named[] }) {
  const { product_id: productId, store_id: storeId, ...rest } = scope;
  const links = [
    { label: "商品", id: productId, href: `/products/${productId}`, name: products.find((item) => item.id === Number(productId))?.name },
    { label: "店铺", id: storeId, href: `/stores/${storeId}`, name: stores.find((item) => item.id === Number(storeId))?.name },
  ].filter((item) => item.id !== undefined && item.id !== null);
  return (
    <div className="grid gap-2 text-sm">
      {links.map((item) => (
        <p key={item.label}><span className="text-slate-500">{item.label}：</span>{item.name ? <Link href={item.href} className="text-cyan-700 hover:underline">{item.name}</Link> : `#${item.id}`}</p>
      ))}
      {links.length === 0 || Object.keys(rest).length > 0 ? <StructuredView value={rest} emptyText="未指定商品或店铺" /> : null}
    </div>
  );
}
