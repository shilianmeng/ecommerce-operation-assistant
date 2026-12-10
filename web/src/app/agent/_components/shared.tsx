import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { parseApiDate } from "@/lib/api-date";
import { RISK_LABELS } from "@/lib/field-labels";
import type { AgentRiskLevel, AgentTaskStatus } from "@/types";

const statusLabels: Record<AgentTaskStatus, string> = {
  queued: "排队中",
  running: "执行中",
  awaiting_approval: "待审批",
  completed: "已完成",
  failed: "失败",
  cancelled: "已取消",
};

const statusTones: Record<AgentTaskStatus, string> = {
  queued: "bg-slate-100 text-slate-700",
  running: "bg-cyan-100 text-cyan-800",
  awaiting_approval: "bg-amber-100 text-amber-800",
  completed: "bg-emerald-100 text-emerald-800",
  failed: "bg-rose-100 text-rose-800",
  cancelled: "bg-slate-100 text-slate-500",
};

const riskTones: Record<AgentRiskLevel, string> = {
  R0: "bg-sky-50 text-sky-700",
  R1: "bg-emerald-50 text-emerald-700",
  R2: "bg-amber-50 text-amber-700",
  R3: "bg-rose-50 text-rose-700",
};

/** 风险等级徽标：等级加业务说法。 */
export function RiskBadge({ level }: { level: AgentRiskLevel }) {
  return <span className={`w-fit shrink-0 rounded-md px-2 py-1 text-xs font-semibold ${riskTones[level]}`}>{level} · {RISK_LABELS[level] ?? ""}</span>;
}

export function StatusBadge({ status }: { status: AgentTaskStatus }) {
  return <span className={`w-fit shrink-0 rounded-md px-2 py-1 text-xs font-medium ${statusTones[status]}`}>{statusLabels[status]}</span>;
}

export function EmptyText({ text }: { text: string }) {
  return <div className="rounded-md border border-dashed border-slate-300 bg-white px-4 py-8 text-center text-sm text-slate-500">{text}</div>;
}

/** 带标题的信息块。 */
export function InfoPanel({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="rounded-md bg-slate-50 p-3"><p className="text-xs font-semibold text-slate-500">{title}</p><div className="mt-2">{children}</div></div>;
}

/**
 * 左边列表、右边详情。窄屏放不下两栏：地址栏里没有选中项时只显示列表，
 * 选中后只显示详情，并给一个返回列表的链接。
 */
export function MasterDetail({
  list,
  detail,
  opened,
  backHref,
  listLabel,
}: {
  list: React.ReactNode;
  detail: React.ReactNode;
  opened: boolean;
  backHref: string;
  listLabel: string;
}) {
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
      <nav aria-label={listLabel} className={`${opened ? "hidden lg:block" : ""} lg:sticky lg:top-18 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto`}>
        {list}
      </nav>
      <div className={`min-w-0 ${opened ? "" : "hidden lg:block"}`}>
        <Link href={backHref} className="mb-3 inline-flex h-9 items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-950 lg:hidden">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          返回{listLabel}
        </Link>
        {detail}
      </div>
    </div>
  );
}

/** 列表里的一行，选中时高亮。 */
export function ListItem({ href, selected, children }: { href: string; selected: boolean; children: React.ReactNode }) {
  return (
    <li>
      <Link
        href={href}
        aria-current={selected ? "true" : undefined}
        className={`block rounded-md border p-3 transition ${selected ? "border-slate-200 bg-white lg:border-indigo-600 lg:bg-indigo-50/50" : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"}`}
      >
        {children}
      </Link>
    </li>
  );
}

/** 格式化日期，统一本地化和展示规则。 */
export function formatDate(value: string) {
  return new Intl.DateTimeFormat("zh-CN", { dateStyle: "medium", timeStyle: "short" }).format(parseApiDate(value));
}
