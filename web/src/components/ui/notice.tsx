import { AlertTriangle, CheckCircle2, Info, Loader2, XCircle } from "lucide-react";

export type NoticeTone = "success" | "warning" | "error" | "info" | "running";

const toneStyles: Record<NoticeTone, string> = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-800",
  warning: "border-amber-200 bg-amber-50 text-amber-800",
  error: "border-rose-200 bg-rose-50 text-rose-700",
  info: "border-sky-200 bg-sky-50 text-sky-800",
  running: "border-sky-200 bg-sky-50 text-sky-800",
};

const toneIcons = {
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle,
  info: Info,
  running: Loader2,
} as const;

/** 统一的操作结果提示：颜色固定且一律带图标和文字，就近放在操作区域旁边。 */
export function Notice({ tone, children }: { tone: NoticeTone; children: React.ReactNode }) {
  const Icon = toneIcons[tone];
  return (
    <div className={`flex items-start gap-2 rounded-md border px-3 py-2 text-sm ${toneStyles[tone]}`} role="status">
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${tone === "running" ? "animate-spin" : ""}`} aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}

/** 状态徽标：绿=完成，黄=待处理，蓝=进行中，红=失败，灰=无/未开始；颜色始终配文字。 */
export function StatusBadge({ tone, label }: { tone: "done" | "todo" | "running" | "failed" | "idle"; label: string }) {
  const styles = {
    done: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    todo: "bg-amber-50 text-amber-800 ring-amber-200",
    running: "bg-sky-50 text-sky-700 ring-sky-200",
    failed: "bg-rose-50 text-rose-700 ring-rose-200",
    idle: "bg-slate-100 text-slate-600 ring-slate-200",
  }[tone];
  return <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset ${styles}`}>{label}</span>;
}
