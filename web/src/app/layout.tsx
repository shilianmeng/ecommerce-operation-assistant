import type { Metadata } from "next";

import { AppShell, type ShellTaskBadge, type ShellUser } from "@/components/app-shell/app-shell";
import { getAgentApprovals, getAgentTasks, getCurrentUser } from "@/lib/api";
import { getActiveWorkspaceId, getAuthToken } from "@/lib/session";
import "./globals.css";

export const metadata: Metadata = {
  title: "电商运营助手",
  description: "AI 单品运营工作台",
};

/** 渲染 RootLayout 组件：读取登录态与后台任务概况，交给全局外框（侧边导航 + 顶栏）。 */
export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const token = await getAuthToken();
  const currentUser = token ? await getCurrentUser(token) : null;
  const user: ShellUser = currentUser
    ? { displayName: currentUser.display_name, canEdit: Boolean(currentUser.permissions.can_edit) }
    : null;
  const taskBadge = currentUser ? await loadTaskBadge() : null;

  return (
    <html lang="zh-CN" className="h-full antialiased">
      <body className="min-h-full">
        <AppShell user={user} taskBadge={taskBadge}>
          {children}
        </AppShell>
      </body>
    </html>
  );
}

/** 后台任务角标只复用已有的 Agent 任务/审批接口；没有当前 Workspace 或接口不可用时不显示角标。 */
async function loadTaskBadge(): Promise<ShellTaskBadge> {
  const workspaceId = await getActiveWorkspaceId();
  if (!workspaceId) return null;
  try {
    const [tasks, approvals] = await Promise.all([getAgentTasks(workspaceId), getAgentApprovals(workspaceId)]);
    return {
      active: tasks.filter((task) => task.status === "queued" || task.status === "running").length,
      awaitingApproval: approvals.filter((approval) => approval.status === "pending").length,
    };
  } catch {
    return null;
  }
}
