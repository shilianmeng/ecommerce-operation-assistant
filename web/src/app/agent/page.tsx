import { Bot, XCircle } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AgentTaskAutoRefresh } from "@/components/agent-task-auto-refresh";
import {
  AgentApiError,
  getAgentApprovals,
  getAgentCatalog,
  getAgentMemories,
  getAgentTasks,
  getCurrentUser,
  getWorkspaces,
  getWorkspaceProducts,
  getWorkspaceStores,
} from "@/lib/api";
import { agentUrl, isAgentTab, type AgentTab } from "@/lib/agent-url";
import { statusSignature } from "@/lib/status-signature";
import { getActiveWorkspaceId, getAuthToken } from "@/lib/session";

import { ApprovalsTab } from "./_components/approvals-tab";
import { HelpTab } from "./_components/help-tab";
import { MemoryTab } from "./_components/memory-tab";
import { NewTaskTab } from "./_components/new-task-tab";
import { TasksTab } from "./_components/tasks-tab";

type AgentCenterProps = {
  searchParams?: Promise<{ workspace?: string; tab?: string; approval?: string; task?: string; result?: string; message?: string }>;
};

/** Agent 中心：按标签分开审批、任务、发起、记忆和帮助，标签和选中项都记在地址栏。 */
export default async function AgentCenter({ searchParams }: AgentCenterProps) {
  const token = await getAuthToken();
  if (!token) {
    redirect("/login");
  }
  const query = searchParams ? await searchParams : {};
  const activeWorkspaceId = await getActiveWorkspaceId();
  let workspaces: Awaited<ReturnType<typeof getWorkspaces>>;
  let currentUser: Awaited<ReturnType<typeof getCurrentUser>>;
  try {
    [workspaces, currentUser] = await Promise.all([getWorkspaces(), getCurrentUser(token)]);
  } catch (error) {
    if (error instanceof AgentApiError && error.status === 401) redirect("/login?expired=1");
    return <AgentServiceError />;
  }
  if (!currentUser) redirect("/login?expired=1");
  const workspace = selectWorkspace(
    workspaces,
    query.workspace ?? activeWorkspaceId?.toString(),
  );
  if (!workspace) {
    return <EmptyWorkspace />;
  }
  const workspaceId = workspace.workspace.id;
  let resources;
  try {
    resources = await Promise.all([
      getAgentCatalog(workspaceId),
      getAgentTasks(workspaceId),
      getAgentApprovals(workspaceId),
      getAgentMemories(workspaceId),
      getWorkspaceProducts(workspaceId),
      getWorkspaceStores(workspaceId),
    ]);
  } catch (error) {
    if (error instanceof AgentApiError && error.status === 401) redirect("/login?expired=1");
    return <AgentServiceError />;
  }
  const [catalog, tasks, approvals, memories, products, stores] = resources;
  const canEdit = workspace.membership.role !== "viewer";
  const activeCount = tasks.filter((task) => ["queued", "running"].includes(task.status)).length;
  const workflowTitles = new Map((catalog?.workflows ?? []).map((workflow) => [workflow.key, workflow.title]));
  if (!isAgentTab(query.tab)) {
    // 没指定标签时先看有没有待审批，并把结果写进地址栏：之后自动刷新不会突然换标签。
    redirect(agentUrl({ tab: approvals.length > 0 ? "approvals" : "tasks", workspaceId }, { result: query.result, message: query.message }));
  }
  const tab = query.tab;
  const failed = query.result === "failed";
  const tabs: Array<{ key: AgentTab; label: string; count?: number; tone?: string }> = [
    { key: "approvals", label: "待审批", count: approvals.length, tone: "bg-amber-100 text-amber-800" },
    { key: "tasks", label: "任务", count: activeCount, tone: "bg-cyan-100 text-cyan-800" },
    { key: "new", label: "发起任务" },
    { key: "memory", label: "记忆" },
    { key: "help", label: "帮助" },
  ];

  return (
    <main className="px-4 py-6 text-slate-950 lg:px-6">
      <AgentTaskAutoRefresh workspaceId={workspaceId} active={activeCount > 0} initialSignature={`${statusSignature(tasks)}|${statusSignature(approvals)}`} />
      <div className="mx-auto flex max-w-7xl flex-col gap-4">
        <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-950">Agent 中心</h1>
            <p className="mt-1 text-sm text-slate-500">会改动正式数据的操作，要你确认后才会执行。</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {workspaces.length > 1 ? (
              <form action="/agent/workspaces/select" method="post">
                <select
                  name="workspace_id"
                  defaultValue={workspaceId}
                  className="h-9 rounded-md border border-slate-200 bg-white px-3 text-sm"
                  aria-label="切换 Workspace"
                >
                  {workspaces.map((item) => (
                    <option key={item.workspace.id} value={item.workspace.id}>
                      {item.workspace.name}
                    </option>
                  ))}
                </select>
                <button className="ml-2 h-9 rounded-md border border-slate-200 bg-white px-3 text-sm font-medium hover:bg-slate-50">
                  切换
                </button>
              </form>
            ) : null}
            <span className="inline-flex h-9 items-center rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700">
              {currentUser?.display_name ?? "当前用户"} · {workspace.workspace.name}
            </span>
          </div>
        </header>

        {query.result ? (
          <ResultBanner
            result={query.result}
            message={query.message}
            taskHref={tab === "approvals" && query.task && /^\d+$/.test(query.task) ? agentUrl({ tab: "tasks", workspaceId, taskId: query.task }) : undefined}
          />
        ) : null}

        <nav aria-label="Agent 中心" className="overflow-x-auto border-b border-slate-200">
          <ul className="flex min-w-max gap-1">
            {tabs.map((item) => (
              <li key={item.key}>
                <Link
                  href={agentUrl({ tab: item.key, workspaceId })}
                  aria-current={item.key === tab ? "page" : undefined}
                  className={`inline-flex h-10 items-center gap-1.5 border-b-2 px-2.5 text-sm font-medium sm:px-3 ${item.key === tab ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-600 hover:text-slate-950"}`}
                >
                  {item.label}
                  {item.count ? <span className={`rounded px-1.5 py-0.5 text-xs ${item.tone}`}>{item.key === "tasks" ? `进行中 ${item.count}` : item.count}</span> : null}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {tab === "approvals" ? <ApprovalsTab approvals={approvals} tasks={tasks} products={products} stores={stores} workflowTitles={workflowTitles} workspaceId={workspaceId} selectedId={query.approval} canEdit={canEdit} /> : null}
        {tab === "tasks" ? <TasksTab tasks={tasks} approvals={approvals} products={products} stores={stores} workflowTitles={workflowTitles} workspaceId={workspaceId} selectedId={query.task} canEdit={canEdit} /> : null}
        {tab === "new" ? <NewTaskTab workflows={catalog?.workflows ?? []} products={products} stores={stores} workspaceId={workspaceId} canEdit={canEdit} restoreDraft={failed} /> : null}
        {tab === "memory" ? <MemoryTab memories={memories} workspaceId={workspaceId} canEdit={canEdit} restoreDraft={failed} /> : null}
        {tab === "help" ? <HelpTab agents={catalog?.agents ?? []} /> : null}
      </div>
    </main>
  );
}

/** 渲染 EmptyWorkspace 组件，集中展示空状态Workspace所需的数据、状态和操作入口。 */
function EmptyWorkspace() { return <main className="flex min-h-[60vh] items-center justify-center p-6"><div className="max-w-lg rounded-md border border-slate-200 bg-white p-8 text-center"><Bot className="mx-auto h-8 w-8 text-slate-400" /><h1 className="mt-4 text-xl font-semibold">暂无可用 Workspace</h1><p className="mt-2 text-sm text-slate-500">当前账号还没有加入任何工作区，请联系管理员把你加入工作区后再来。</p></div></main>; }

/** 渲染 AgentServiceError 组件，集中展示Agent服务错误所需的数据、状态和操作入口。 */
function AgentServiceError() { return <main className="flex min-h-[60vh] items-center justify-center p-6"><div className="max-w-lg rounded-md border border-rose-200 bg-white p-8 text-center"><XCircle className="mx-auto h-8 w-8 text-rose-600" /><h1 className="mt-4 text-xl font-semibold">Agent 服务暂不可用</h1><p className="mt-2 text-sm text-slate-500">暂时拿不到 Agent 数据，可能是后端服务没启动或网络异常，请稍后刷新重试。</p></div></main>; }

/** 操作结果提示：成功按动作说明下一步，失败显示后端给出的原因。 */
function ResultBanner({ result, message, taskHref }: { result: string; message?: string; taskHref?: string }) {
  const successText: Record<string, string> = {
    created: "目标已提交，进度会在这里自动更新。",
    approved: "已批准，Agent 会接着执行。",
    rejected: "已拒绝，这次的结果不会被采用。",
    cancelled: "任务已取消。",
    "memory-created": "记忆已保存，之后的任务会参考它。",
  };
  const failed = result === "failed";
  const text = failed ? message || "操作失败，请稍后重试。" : successText[result] ?? "操作已完成。";
  return (
    <div role="status" className={`rounded-md border px-4 py-3 text-sm ${failed ? "border-rose-200 bg-rose-50 text-rose-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>
      {text}
      {!failed && taskHref ? <Link href={taskHref} className="ml-2 font-medium underline">查看任务进度</Link> : null}
    </div>
  );
}

/** 处理选择Workspace交互，维护必要状态并把副作用交给受控路由或后端 API。 */
function selectWorkspace(workspaces: Awaited<ReturnType<typeof getWorkspaces>>, requested?: string) {
  const requestedId = Number(requested);
  return workspaces.find((item) => item.workspace.id === requestedId) ?? workspaces[0] ?? null;
}
