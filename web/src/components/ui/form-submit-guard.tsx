"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";

/**
 * 全站原生 POST 表单的提交守卫：
 * - 提交后按钮变灰、顶部出现“处理中”提示，生成类表单用 data-pending-text 说明大概要等多久；
 * - 同一个表单在跳转完成前再次提交会被拦下，避免连点生成两份；
 * - 客户端组件自己 preventDefault 处理的表单、GET 表单不受影响。
 */
export function FormSubmitGuard() {
  const [pendingText, setPendingText] = useState<string | null>(null);

  useEffect(() => {
    function handleSubmit(event: SubmitEvent) {
      const form = event.target;
      if (!(form instanceof HTMLFormElement) || event.defaultPrevented) return;
      if (form.method.toLowerCase() !== "post" || (form.target && form.target !== "_self")) return;
      if (form.dataset.submitting === "true") {
        event.preventDefault();
        return;
      }
      form.dataset.submitting = "true";
      form.setAttribute("aria-busy", "true");
      setPendingText(form.dataset.pendingText || "正在提交…");
    }

    function reset() {
      document.querySelectorAll<HTMLFormElement>("form[data-submitting]").forEach((form) => {
        delete form.dataset.submitting;
        form.removeAttribute("aria-busy");
      });
      setPendingText(null);
    }

    function handlePageShow(event: PageTransitionEvent) {
      // 浏览器“返回”从缓存恢复页面时，清掉上次留下的提交中状态。
      if (event.persisted) reset();
    }

    document.addEventListener("submit", handleSubmit);
    window.addEventListener("pageshow", handlePageShow);
    return () => {
      document.removeEventListener("submit", handleSubmit);
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, []);

  if (!pendingText) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex justify-center px-4 pt-2" role="status" aria-live="polite">
      <div className="flex items-center gap-2 rounded-md border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-800 shadow-sm">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        {pendingText}
      </div>
    </div>
  );
}
