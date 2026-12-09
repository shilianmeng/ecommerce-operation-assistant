"use client";

import { Menu, ShoppingBag, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { SidebarNav } from "./sidebar-nav";

export type ShellUser = {
  displayName: string;
  canEdit: boolean;
} | null;

export type ShellTaskBadge = {
  active: number;
  awaitingApproval: number;
} | null;

/** 不套外框的页面：登录页保持独立全屏。 */
const BARE_PATHS = ["/login"];

/** 全局外框：左侧导航 + 顶栏（后台任务角标、当前用户、退出）；小屏时导航收进抽屉。 */
export function AppShell({
  user,
  taskBadge,
  children,
}: {
  user: ShellUser;
  taskBadge: ShellTaskBadge;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (BARE_PATHS.some((path) => pathname.startsWith(path))) {
    return <>{children}</>;
  }

  const canEdit = Boolean(user?.canEdit);

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col border-r border-slate-200 bg-white px-3 py-4 lg:flex">
        <Brand />
        <div className="mt-6 flex-1 overflow-y-auto">
          <SidebarNav canEdit={canEdit} />
        </div>
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="关闭导航" className="absolute inset-0 bg-slate-950/30" onClick={() => setMobileOpen(false)} />
          <aside className="relative flex h-full w-64 flex-col bg-white px-3 py-4 shadow-xl">
            <div className="flex items-center justify-between">
              <Brand />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100"
                aria-label="关闭导航"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-6">
              <SidebarNav canEdit={canEdit} onNavigate={() => setMobileOpen(false)} />
            </div>
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur lg:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="打开导航"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="lg:hidden">
              <Brand compact />
            </div>
          </div>

          <div className="flex items-center gap-2">
            {taskBadge ? <TaskBadge badge={taskBadge} /> : null}
            {user ? (
              <form action="/logout" method="post" className="flex items-center gap-2">
                <span className="hidden h-9 items-center rounded-md px-2 text-sm text-slate-600 sm:inline-flex">
                  {user.displayName}
                  {!user.canEdit ? <span className="ml-2 rounded bg-amber-50 px-1.5 py-0.5 text-xs text-amber-800 ring-1 ring-amber-200">只读</span> : null}
                </span>
                <button type="submit" className="btn-secondary">
                  退出
                </button>
              </form>
            ) : (
              <Link href="/login" className="btn-secondary">
                登录
              </Link>
            )}
          </div>
        </header>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2 px-2">
      <span className="flex h-8 w-8 items-center justify-center rounded-md bg-indigo-600 text-white">
        <ShoppingBag className="h-4 w-4" aria-hidden="true" />
      </span>
      {compact ? null : <span className="text-sm font-semibold text-slate-950">电商运营助手</span>}
    </Link>
  );
}

/** 后台任务角标：汇总当前 Workspace 的 Agent 任务（进行中 / 待审批），点开进入 Agent 中心任务区。 */
function TaskBadge({ badge }: { badge: NonNullable<ShellTaskBadge> }) {
  const total = badge.active + badge.awaitingApproval;
  return (
    <Link
      href="/agent#task-center"
      className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
      title="后台任务"
    >
      <span className="hidden sm:inline">后台任务</span>
      {total === 0 ? <span className="text-slate-400">无</span> : null}
      {badge.active > 0 ? <span className="rounded bg-sky-50 px-1.5 py-0.5 text-sky-700">进行中 {badge.active}</span> : null}
      {badge.awaitingApproval > 0 ? (
        <span className="rounded bg-amber-50 px-1.5 py-0.5 text-amber-800">待审批 {badge.awaitingApproval}</span>
      ) : null}
    </Link>
  );
}
