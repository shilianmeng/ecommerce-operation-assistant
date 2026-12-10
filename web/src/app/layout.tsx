import type { Metadata } from "next";

import { Suspense } from "react";

import { AppShell, type ShellUser } from "@/components/app-shell/app-shell";
import { TaskBadge, TaskBadgeSkeleton } from "@/components/app-shell/task-badge";
import { FormSubmitGuard } from "@/components/ui/form-submit-guard";
import { getCurrentUser } from "@/lib/api";
import { getAuthToken } from "@/lib/session";
import "./globals.css";

export const metadata: Metadata = {
  title: "电商运营助手",
  description: "AI 单品运营工作台",
};

/** 渲染 RootLayout 组件：读取登录态，后台任务角标独立异步加载，交给全局外框（侧边导航 + 顶栏）。 */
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
  // 角标独立流式加载：任务/审批接口慢时不拖住页面首屏。
  const taskBadge = currentUser ? (
    <Suspense fallback={<TaskBadgeSkeleton />}>
      <TaskBadge />
    </Suspense>
  ) : null;

  return (
    <html lang="zh-CN" className="h-full antialiased">
      <body className="min-h-full">
        <FormSubmitGuard />
        <AppShell user={user} taskBadge={taskBadge}>
          {children}
        </AppShell>
      </body>
    </html>
  );
}
