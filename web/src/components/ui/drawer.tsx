"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** 不回填的字段：文件无法回填，密码不落 sessionStorage。 */
const SKIP_INPUT_TYPES = new Set(["file", "password", "hidden", "submit", "button", "reset"]);

export type SavedForms = Array<Array<[string, string, boolean]>>;

/**
 * 右侧抽屉：开关由 URL 参数驱动，不依赖客户端状态。
 * 表单仍用原来的 <form action> 提交；成功后路由重定向不带抽屉参数，抽屉自然关闭；
 * 失败时页面根据原有的 ?xxx=failed 参数重新打开抽屉并显示原因。
 * 提交前把已填内容暂存到 sessionStorage，失败重开时回填；正常打开时清掉暂存。
 * 键盘：Esc 关闭，Tab 焦点限制在抽屉内，关闭后焦点回到原来的位置。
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
    <DrawerPanel title={title} description={description} closeHref={closeHref} error={error}>
      {children}
    </DrawerPanel>
  );
}

function DrawerPanel({
  title,
  description,
  closeHref,
  error,
  children,
}: {
  title: string;
  description?: string;
  closeHref: string;
  error?: string | null;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const panelRef = useRef<HTMLDivElement>(null);
  const storageKey = `drawer-form:${pathname}:${title}`;

  // 失败重开时回填已填内容；正常打开时清掉上一次的暂存。
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    if (!error) {
      safeStorage(() => sessionStorage.removeItem(storageKey));
      return;
    }
    const raw = safeStorage(() => sessionStorage.getItem(storageKey));
    if (!raw) return;
    try {
      restoreForms(panel, JSON.parse(raw) as SavedForms);
    } catch {
      // 暂存内容损坏时忽略，保持表单默认值。
    }
  }, [error, storageKey]);

  // 焦点：打开时移入抽屉，关闭后回到打开前的元素。
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const previous = document.activeElement as HTMLElement | null;
    const first = panel.querySelector<HTMLElement>(
      ".drawer-body input:not([type=hidden]):not([disabled]), .drawer-body select:not([disabled]), .drawer-body textarea:not([disabled])",
    );
    (first ?? panel).focus();
    return () => {
      if (previous && previous !== document.body && document.contains(previous)) previous.focus();
    };
  }, []);

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      router.push(closeHref, { scroll: false });
      return;
    }
    if (event.key !== "Tab" || !panelRef.current) return;
    const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (el) => el.getClientRects().length > 0,
    );
    if (items.length === 0) {
      event.preventDefault();
      panelRef.current.focus();
      return;
    }
    const firstItem = items[0];
    const lastItem = items[items.length - 1];
    const active = document.activeElement;
    const inside = active instanceof Node && panelRef.current.contains(active);
    if (event.shiftKey && (!inside || active === firstItem || active === panelRef.current)) {
      event.preventDefault();
      lastItem.focus();
    } else if (!event.shiftKey && (!inside || active === lastItem)) {
      event.preventDefault();
      firstItem.focus();
    }
  }

  function handleSubmit() {
    const panel = panelRef.current;
    if (!panel) return;
    safeStorage(() => sessionStorage.setItem(storageKey, JSON.stringify(collectForms(panel))));
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end" onKeyDown={handleKeyDown}>
      <Link href={closeHref} scroll={false} aria-label="关闭" tabIndex={-1} className="absolute inset-0 bg-slate-950/30" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onSubmitCapture={handleSubmit}
        className="relative flex h-full w-full max-w-lg flex-col bg-white shadow-xl outline-none"
      >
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
            <div role="alert" className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              失败：{error}
            </div>
          ) : null}
          {children}
        </div>
      </div>
    </div>
  );
}

function fieldsOf(form: HTMLFormElement) {
  return Array.from(form.elements)
    .filter(
      (el): el is HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement =>
        // 隐藏字段默认不暂存（多是服务端给的 id）；带 data-draft 的隐藏字段（如分镜编辑器的 scenes_json）要暂存。
        (el instanceof HTMLInputElement && (!SKIP_INPUT_TYPES.has(el.type) || (el.type === "hidden" && "draft" in el.dataset))) ||
        el instanceof HTMLSelectElement ||
        el instanceof HTMLTextAreaElement,
    )
    .filter((el) => el.name);
}

/** 按「表单序号 + 字段顺序」记录每个字段的值（勾选框记 checked）。 */
export function collectForms(panel: HTMLElement): SavedForms {
  return Array.from(panel.querySelectorAll("form")).map((form) =>
    fieldsOf(form).map((el): [string, string, boolean] => [
      el.name,
      el.value,
      el instanceof HTMLInputElement && (el.type === "checkbox" || el.type === "radio") ? el.checked : false,
    ]),
  );
}

export function restoreForms(panel: HTMLElement, saved: SavedForms) {
  Array.from(panel.querySelectorAll("form")).forEach((form, formIndex) => {
    const entries = saved[formIndex];
    if (!entries) return;
    fieldsOf(form).forEach((el, fieldIndex) => {
      const entry = entries[fieldIndex];
      if (!entry || entry[0] !== el.name) return;
      if (el instanceof HTMLInputElement && (el.type === "checkbox" || el.type === "radio")) {
        el.checked = entry[2];
      } else {
        el.value = entry[1];
        // 受控组件（如分镜编辑器）的隐藏字段改值后要通知它同步自己的 state，否则下次渲染会被旧值盖回去。
        if (el instanceof HTMLInputElement && el.type === "hidden") el.dispatchEvent(new Event(DRAFT_RESTORED_EVENT));
        // 联动下拉（店铺/商品）的选中值存在组件 state 里，补发 change 让它跟上。
        if (el instanceof HTMLSelectElement) el.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });
  });
}

export const DRAFT_RESTORED_EVENT = "draft-restored";

export function safeStorage<T>(fn: () => T): T | null {
  try {
    return fn();
  } catch {
    return null;
  }
}
