import Link from "next/link";

import { Notice, StatusBadge } from "@/components/ui/notice";
import { getAgentApprovals } from "@/lib/api";
import { agentUrl } from "@/lib/agent-url";
import { parseApiDate } from "@/lib/api-date";
import { RISK_LABELS } from "@/lib/field-labels";
import { missingProductInfo } from "@/lib/product-next-action";
import { resolveWorkspaceId } from "@/lib/workspace";
import type { Product } from "@/types";

type Todo = { key: string; priority: number; order: number; title: string; detail: string; href: string; action: string; label: string };

/** 所有待办集中排序：即将到期/缺货优先，其次审批、低库存、资料待补。 */
export async function PendingPanel({ products, canEdit }: { products: Product[]; canEdit: boolean }) {
  const items: Todo[] = [];
  // 服务端请求时计算优先级，不在浏览器渲染期间读取时钟。
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  let approvalError = false;
  const workspaceId = await resolveWorkspaceId();
  if (workspaceId) {
    try {
      const approvals = await getAgentApprovals(workspaceId);
      for (const approval of approvals.filter((item) => item.status === "pending")) {
        const expiry = approval.expires_at ? parseApiDate(approval.expires_at).getTime() : Infinity;
        const expired = expiry <= now;
        const urgent = expiry - now < 2 * 60 * 60 * 1000 || approval.risk_level === "R3";
        items.push({
          key: `approval-${approval.id}`, priority: urgent ? 0 : 1, order: expiry,
          title: `审批 #${approval.id} · 任务 #${approval.task_id}`,
          detail: `${RISK_LABELS[approval.risk_level]} · ${approval.expires_at ? `${parseApiDate(approval.expires_at).toLocaleString("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })} 到期` : "未设置到期时间"}`,
          href: agentUrl({ tab: "approvals", workspaceId, approvalId: approval.id }),
          action: expired || !canEdit ? "查看" : "审批", label: expired ? "已到期" : urgent ? "优先审批" : "待审批",
        });
      }
    } catch { approvalError = true; }
  } else { approvalError = true; }

  for (const product of products) {
    const ops = product.operations;
    if (ops?.low_stock_count) items.push({
      key: `stock-${product.id}`, priority: ops.out_of_stock_count ? 0 : 2, order: product.id,
      title: product.name, detail: `${ops.low_stock_count} 个 SKU 达到预警线${ops.out_of_stock_count ? `，其中 ${ops.out_of_stock_count} 个无可用库存` : ""}`,
      href: `/products/${product.id}?tab=overview#sku-inventory`, action: canEdit ? "处理库存" : "查看库存", label: ops.out_of_stock_count ? "缺货" : "低库存",
    });
    const missing = missingProductInfo(product);
    if (missing.length) items.push({
      key: `info-${product.id}`, priority: 3, order: product.id, title: product.name,
      detail: `待补：${missing.join("、")}`, href: `/products/${product.id}?tab=overview${canEdit ? "&drawer=edit" : ""}`,
      action: canEdit ? "补齐资料" : "查看资料", label: "资料待补",
    });
  }
  items.sort((a, b) => a.priority - b.priority || a.order - b.order);

  function row(item: Todo) {
    return <li key={item.key} className="flex items-start gap-3 px-4 py-3 sm:items-center">
      <StatusBadge tone={item.priority === 0 ? "failed" : "todo"} label={item.label} />
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-medium text-slate-950">{item.title}</p>
        <p className="mt-1 text-xs text-slate-500">{item.detail}</p>
      </div>
      <Link href={item.href} className="btn-secondary h-8 shrink-0 px-2 text-xs">{item.action}</Link>
    </li>;
  }
  return (
    <section aria-labelledby="pending-title" className="rounded-lg border border-slate-200 bg-white">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 px-4 py-3">
        <h2 id="pending-title" className="text-base font-semibold text-slate-950">待处理 <span className="ml-1 text-sm text-slate-500">{items.length} 项</span></h2>
        <p className="text-xs text-slate-500">到期审批和缺货优先，审批按到期时间排序</p>
      </div>
      {approvalError ? <div className="m-3"><Notice tone="warning">审批暂未读取到，当前待办数量不含审批。<Link href="/agent?tab=approvals" className="ml-1 underline">前往 Agent 中心</Link></Notice></div> : null}
      {!items.length ? <p className="px-4 py-6 text-sm text-slate-500">{approvalError ? "已读取的商品暂无待办。" : "当前没有待处理事项，可以从商品池继续运营。"}</p> : <ul className="divide-y divide-slate-100">{items.slice(0, 6).map(row)}</ul>}
      {items.length > 6 ? <details className="border-t border-slate-200"><summary className="cursor-pointer px-4 py-3 text-sm font-medium text-indigo-700">展开其余 {items.length - 6} 项待办</summary><ul className="divide-y divide-slate-100">{items.slice(6).map(row)}</ul></details> : null}
    </section>
  );
}
