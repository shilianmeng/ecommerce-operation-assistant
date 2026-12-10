"use client";

import { Bot, LayoutDashboard, Package, Settings, ShieldCheck, Store, Upload, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type NavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  match: (pathname: string) => boolean;
  editOnly?: boolean;
};

const mainItems: NavItem[] = [
  { href: "/", label: "工作台", icon: LayoutDashboard, match: (p) => p === "/" },
  { href: "/products", label: "商品", icon: Package, match: (p) => p.startsWith("/products") },
  { href: "/stores", label: "店铺", icon: Store, match: (p) => p.startsWith("/stores") },
  { href: "/imports", label: "导入中心", icon: Upload, match: (p) => p.startsWith("/imports"), editOnly: true },
  { href: "/agent", label: "Agent 中心", icon: Bot, match: (p) => p.startsWith("/agent") },
];

const settingItems: NavItem[] = [
  { href: "/settings/models", label: "模型配置", icon: Settings, match: (p) => p.startsWith("/settings/models") },
  { href: "/settings/permissions", label: "权限说明", icon: ShieldCheck, match: (p) => p.startsWith("/settings/permissions") },
  { href: "/settings/users", label: "用户管理", icon: Users, match: (p) => p.startsWith("/settings/users") },
];

/** 全局左侧导航；高亮当前所在模块，导入中心与原首页一致只对可编辑账号显示。 */
export function SidebarNav({ canEdit, onNavigate }: { canEdit: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav aria-label="主导航" className="flex flex-col gap-6">
      <ul className="flex flex-col gap-1">
        {mainItems
          .filter((item) => !item.editOnly || canEdit)
          .map((item) => (
            <NavLink key={item.href} item={item} active={item.match(pathname)} onNavigate={onNavigate} />
          ))}
      </ul>
      <div>
        <p className="px-3 pb-1 text-xs font-medium text-slate-400">系统设置</p>
        <ul className="flex flex-col gap-1">
          {settingItems.map((item) => (
            <NavLink key={item.href} item={item} active={item.match(pathname)} onNavigate={onNavigate} />
          ))}
        </ul>
      </div>
    </nav>
  );
}

function NavLink({ item, active, onNavigate }: { item: NavItem; active: boolean; onNavigate?: () => void }) {
  const Icon = item.icon;
  return (
    <li>
      <Link
        href={item.href}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        className={`flex h-9 items-center gap-2.5 rounded-md px-3 text-sm font-medium transition ${
          active ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
        }`}
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
        {item.label}
      </Link>
    </li>
  );
}
