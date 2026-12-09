"use client";

import { useEffect, useRef } from "react";

import { collectForms, restoreForms, safeStorage, type SavedForms } from "@/components/ui/drawer";

/**
 * 给不在抽屉里的原生 <form action> 表单保留输入：提交前暂存到 sessionStorage，
 * 失败重定向回来（restore=true）时回填；其它情况清掉暂存，避免下次打开看到旧内容。
 */
export function FormDraftKeeper({
  storageKey,
  restore,
  children,
}: {
  storageKey: string;
  restore: boolean;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    if (!restore) {
      safeStorage(() => sessionStorage.removeItem(storageKey));
      return;
    }
    const raw = safeStorage(() => sessionStorage.getItem(storageKey));
    if (!raw) return;
    try {
      restoreForms(root, JSON.parse(raw) as SavedForms);
    } catch {
      // 暂存内容损坏时忽略，保持表单默认值。
    }
    root.querySelector<HTMLElement>("input:not([type=hidden])")?.focus();
  }, [restore, storageKey]);

  function handleSubmit() {
    const root = ref.current;
    if (!root) return;
    safeStorage(() => sessionStorage.setItem(storageKey, JSON.stringify(collectForms(root))));
  }

  return (
    <div ref={ref} onSubmitCapture={handleSubmit}>
      {children}
    </div>
  );
}
