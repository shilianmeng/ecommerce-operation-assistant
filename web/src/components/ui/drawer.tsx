import { X } from "lucide-react";
import Link from "next/link";

/**
 * 右侧抽屉：开关由 URL 参数驱动（服务端渲染），不依赖客户端状态。
 * 表单仍用原来的 <form action> 提交；成功后路由重定向不带抽屉参数，抽屉自然关闭；
 * 失败时页面根据原有的 ?xxx=failed 参数重新打开抽屉并显示原因。
 */
export function Drawer({
  open,
  title,
  description,
  closeHref,
  error,
  children,
}: {
  open: boolean;
  title: string;
  description?: string;
  closeHref: string;
  error?: string | null;
  children: React.ReactNode;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={title}>
      <Link href={closeHref} scroll={false} aria-label="关闭" className="absolute inset-0 bg-slate-950/30" />
      <div className="relative flex h-full w-full max-w-lg flex-col bg-white shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-950">{title}</h2>
            {description ? <p className="mt-1 text-sm text-slate-500">{description}</p> : null}
          </div>
          <Link
            href={closeHref}
            scroll={false}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="关闭"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="drawer-body flex-1 overflow-y-auto px-5 py-5">
          {error ? (
            <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              失败：{error}
            </div>
          ) : null}
          {children}
        </div>
      </div>
    </div>
  );
}
