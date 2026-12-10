import Link from "next/link";

import { getAgentApprovals, getAgentTasks } from "@/lib/api";
import { resolveWorkspaceId } from "@/lib/workspace";

/**
 * 后台任务角标：汇总当前 Workspace 的 Agent 任务（进行中 / 待审批），有待审批时点开进审批，否则进任务列表。
 * 只复用已有的 Agent 任务/审批接口；在 layout 里包 Suspense，接口慢时页面先出、角标后到。
 * 没有当前 Workspace 或接口不可用时不显示。
 */
export async function TaskBadge() {
  const workspaceId = await resolveWorkspaceId();
  if (!workspaceId) return null;
  let active = 0;
  let awaitingApproval = 0;
  try {
    const [tasks, approvals] = await Promise.all([getAgentTasks(workspaceId), getAgentApprovals(workspaceId)]);
    active = tasks.filter((task) => task.status === "queued" || task.status === "running").length;
    awaitingApproval = approvals.filter((approval) => approval.status === "pending").length;
  } catch {
    return null;
  }
  const total = active + awaitingApproval;
  return (
    <Link
      href={awaitingApproval > 0 ? "/agent?tab=approvals" : "/agent?tab=tasks"}
      className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
      title="后台任务"
    >
      <span className="hidden sm:inline">后台任务</span>
      {total === 0 ? <span className="text-slate-400">无</span> : null}
      {active > 0 ? <span className="rounded bg-sky-50 px-1.5 py-0.5 text-sky-700">进行中 {active}</span> : null}
      {awaitingApproval > 0 ? (
        <span className="rounded bg-amber-50 px-1.5 py-0.5 text-amber-800">待审批 {awaitingApproval}</span>
      ) : null}
    </Link>
  );
}

/** 角标加载中的占位：尺寸与角标一致，避免顶栏跳动。 */
export function TaskBadgeSkeleton() {
  return (
    <span className="inline-flex h-9 items-center rounded-md border border-slate-200 px-2.5 text-xs text-slate-400" aria-busy="true">
      <span className="hidden sm:inline">后台任务</span>
      <span className="ml-1.5">…</span>
    </span>
  );
}
