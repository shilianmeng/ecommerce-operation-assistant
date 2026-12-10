import { X } from "lucide-react";
import Link from "next/link";

import { Notice } from "@/components/ui/notice";

/** 显示路由带回来的操作结果（notice / notice_tone 参数），可关闭。 */
export function ResultNotice({
  message,
  tone,
  dismissHref,
}: {
  message?: string;
  tone?: string;
  dismissHref: string;
}) {
  if (!message) return null;
  return (
    <div className="relative">
      <Notice tone={tone === "error" ? "error" : "success"}>
        <span className="pr-8">{message}</span>
      </Notice>
      <Link
        href={dismissHref}
        scroll={false}
        aria-label="关闭提示"
        className="absolute right-2 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded text-current opacity-60 hover:opacity-100"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </Link>
    </div>
  );
}
