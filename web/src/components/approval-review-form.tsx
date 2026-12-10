"use client";

import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

import { safeStorage } from "@/components/ui/drawer";
import { INTERNAL_FIELDS, fieldLabel } from "@/lib/field-labels";

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

/**
 * Agent 中心的审批表单：把待审批的产出按字段展示成可编辑表单。
 * 没改就“直接批准”，改过就把修改后的结构作为 edited_output 一起提交；内部字段原样保留。
 * 改到一半去看别的审批、刷新或提交失败，回来时都从 sessionStorage 接着改。
 */
export function ApprovalReviewForm(props: ApprovalReviewFormProps) {
  // 服务端读不到浏览器里的草稿：先按原始产出渲染，进浏览器后换 key 重建一次，带上草稿。
  const mounted = useSyncExternalStore(subscribeNothing, () => true, () => false);
  return <ApprovalReviewEditor key={mounted ? "client" : "server"} {...props} mounted={mounted} />;
}

type ApprovalReviewFormProps = {
  approvalId: number;
  taskId: number;
  workspaceId: number;
  draftOutput: unknown;
  canEdit: boolean;
};

const subscribeNothing = () => () => {};

function ApprovalReviewEditor({ approvalId, taskId, workspaceId, draftOutput, canEdit, mounted }: ApprovalReviewFormProps & { mounted: boolean }) {
  const original = useMemo(() => toJson(draftOutput), [draftOutput]);
  const storageKey = `agent-approval-draft:${workspaceId}:${approvalId}`;
  const [saved] = useState<Json | undefined>(() => (mounted && canEdit ? readDraft(storageKey, original) : undefined));
  const [draft, setDraft] = useState<Json>(saved ?? original);
  const [editing, setEditing] = useState(false);
  // 撤销修改时换一个 key，让“每行一条”输入框里的本地文本也一起重置。
  const [resetCount, setResetCount] = useState(0);
  const changed = JSON.stringify(draft) !== JSON.stringify(original);
  const editable = isObject(draft) && Object.keys(draft).length > 0;
  const risks = [...new Set(collectRisks(draft))];

  useEffect(() => {
    if (!mounted || !canEdit) return;
    safeStorage(() =>
      changed
        ? sessionStorage.setItem(storageKey, JSON.stringify({ original, draft }))
        : sessionStorage.removeItem(storageKey),
    );
  }, [mounted, canEdit, changed, storageKey, original, draft]);

  return (
    <form
      action={`/agent/approvals/${approvalId}/decision`}
      method="post"
      className="grid gap-4"
      onKeyDown={(event) => {
        // 表单里有“批准”和“拒绝”两个提交按钮，在输入框里按回车不提交，避免误批准。
        if (event.key === "Enter" && event.target instanceof HTMLInputElement) event.preventDefault();
      }}
    >
      <input type="hidden" name="workspace_id" value={workspaceId} />
      <input type="hidden" name="task_id" value={taskId} />
      {saved !== undefined && changed ? (
        <p role="status" className="rounded-md bg-sky-50 px-3 py-2 text-sm text-sky-800">已恢复你上次没提交的修改，不要的话点「撤销修改」。</p>
      ) : null}
      {changed ? <input type="hidden" name="edited_output" value={JSON.stringify(draft)} /> : null}
      {editable ? (
        <>
          <section className="rounded-md border border-slate-200 bg-slate-50 p-3">
            <h3 className="text-sm font-semibold text-slate-950">准备采用的内容{changed ? "（含你的修改）" : ""}</h3>
            <dl className="mt-3 grid gap-3">
              {Object.entries(draft).filter(([key]) => !INTERNAL_FIELDS.has(key)).map(([key, value]) => (
                <div key={key}>
                  <dt className="text-xs font-medium text-slate-500">{fieldLabel(key)}{Array.isArray(value) ? ` · ${value.length} 项` : ""}</dt>
                  <dd className="mt-1 break-words text-sm leading-6 text-slate-800">{summarize(value)}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-3 border-t border-slate-200 pt-3">
              <h4 className="text-xs font-semibold text-amber-800">风险提示</h4>
              {risks.length ? <ul className="mt-1 list-disc space-y-1 pl-4 text-sm text-slate-700">{risks.slice(0, 3).map((risk) => <li key={risk}>{risk}</li>)}</ul> : <p className="mt-1 text-sm text-slate-500">产出未列出具体风险，请核对完整内容后再批准。</p>}
              {risks.length > 3 ? <p className="mt-1 text-xs text-slate-500">另有 {risks.length - 3} 条，见完整内容。</p> : null}
            </div>
            <details className="mt-3 border-t border-slate-200 pt-3">
              <summary className="cursor-pointer text-sm font-medium text-indigo-700">查看完整内容</summary>
              <div className="mt-3"><OutputReadOnly value={draft} /></div>
            </details>
          </section>
          {canEdit ? <button type="button" className="btn-secondary w-fit" aria-expanded={editing} aria-controls={`approval-editor-${approvalId}`} onClick={() => setEditing(!editing)}>{editing ? "收起编辑" : "编辑内容"}</button> : null}
          <div id={`approval-editor-${approvalId}`} hidden={!editing}>
            <div key={resetCount} className="grid gap-3 rounded-md bg-white p-1">
              <FieldEditor value={draft} onChange={setDraft} disabled={!canEdit} path="root" depth={0} />
            </div>
          </div>
        </>
      ) : (
        <p className="text-sm text-slate-500">这一步没有可编辑的产出，确认后直接继续执行。</p>
      )}
      {canEdit ? (
        <div className={`${editing ? "sticky bottom-0" : ""} -mx-4 -mb-4 flex flex-wrap gap-2 rounded-b-md border-t border-slate-200 bg-white px-4 py-3 lg:-mx-5 lg:-mb-5 lg:px-5`}>
          <button
            type="submit"
            name="decision"
            value="approve"
            className="btn-primary"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {changed ? "保存修改并批准" : "直接批准"}
          </button>
          {changed ? (
            <button
              type="button"
              onClick={() => {
                setDraft(original);
                setResetCount((count) => count + 1);
              }}
              className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              撤销修改
            </button>
          ) : null}
          <button
            type="submit"
            name="decision"
            value="reject"
            className="inline-flex h-9 items-center gap-2 rounded-md border border-rose-200 bg-white px-3 text-sm font-medium text-rose-700 hover:bg-rose-50"
          >
            <XCircle className="h-4 w-4" aria-hidden="true" />
            拒绝
          </button>
        </div>
      ) : null}
    </form>
  );
}

/** 摘要只截短展示，不改提交内容；完整内容和编辑器始终可展开。 */
function summarize(value: Json): string {
  if (value === null) return "未填写";
  if (Array.isArray(value)) return value.length ? value.slice(0, 2).map(summarize).join("；").slice(0, 180) + (value.length > 2 ? "…" : "") : "暂无内容";
  if (isObject(value)) {
    const headline = value.summary ?? value.title ?? value.recommendation ?? value.positioning;
    if (headline !== undefined) return summarize(headline);
    return Object.entries(value).filter(([key]) => !INTERNAL_FIELDS.has(key)).slice(0, 3).map(([key, item]) => `${fieldLabel(key)}：${summarize(item)}`).join("；").slice(0, 180);
  }
  const text = typeof value === "boolean" ? (value ? "是" : "否") : String(value);
  return text.length > 180 ? text.slice(0, 180) + "…" : text;
}

function collectRisks(value: Json): string[] {
  if (Array.isArray(value)) return value.flatMap(collectRisks);
  if (!isObject(value)) return [];
  return Object.entries(value).filter(([key]) => !INTERNAL_FIELDS.has(key)).flatMap(([key, item]) =>
    ["risks", "risk_controls", "guardrails"].includes(key)
      ? (Array.isArray(item) ? item : [item]).filter((risk) => risk !== null && risk !== "").map(summarize)
      : collectRisks(item),
  );
}

function OutputReadOnly({ value }: { value: Json }) {
  if (Array.isArray(value)) return <ul className="grid list-disc gap-2 pl-4">{value.map((item, index) => <li key={index}><OutputReadOnly value={item} /></li>)}</ul>;
  if (isObject(value)) return <dl className="grid gap-3">{Object.entries(value).filter(([key]) => !INTERNAL_FIELDS.has(key)).map(([key, item]) => <div key={key}><dt className="text-xs font-medium text-slate-500">{fieldLabel(key)}</dt><dd className="mt-1 border-l border-slate-200 pl-3"><OutputReadOnly value={item} /></dd></div>)}</dl>;
  return <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{value === null ? "未填写" : typeof value === "boolean" ? (value ? "是" : "否") : String(value)}</p>;
}

/** 按值的类型渲染编辑控件：文本 → 输入框，字符串数组 → 每行一条，对象 → 分组，对象数组 → 卡片。 */
function FieldEditor({
  value,
  onChange,
  disabled,
  path,
  depth,
}: {
  value: Json;
  onChange: (value: Json) => void;
  disabled: boolean;
  path: string;
  depth: number;
}) {
  if (typeof value === "string") {
    return (
      <textarea
        id={path}
        value={value}
        rows={Math.min(6, Math.max(1, Math.ceil(value.length / 48)))}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="w-full resize-y rounded-md border border-slate-200 px-3 py-2 text-sm leading-6 outline-none focus:border-indigo-500 disabled:bg-slate-50"
      />
    );
  }
  if (typeof value === "number") {
    return (
      <input
        id={path}
        type="number"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value === "" ? 0 : Number(event.target.value))}
        className="h-9 w-40 rounded-md border border-slate-200 px-3 text-sm outline-none focus:border-indigo-500 disabled:bg-slate-50"
      />
    );
  }
  if (typeof value === "boolean") {
    return <span className="text-sm text-slate-700">{value ? "是" : "否"}</span>;
  }
  if (Array.isArray(value)) {
    if (value.every((item) => typeof item === "string")) {
      return <LinesEditor id={path} items={value as string[]} disabled={disabled} onChange={onChange} />;
    }
    if (value.every((item) => isObject(item)) && depth < 4) {
      return (
        <div className="grid gap-3 lg:grid-cols-2">
          {value.map((item, index) => (
            <div key={index} className="grid gap-3 rounded-md border border-slate-200 p-3">
              <span className="text-xs font-semibold text-slate-400">第 {index + 1} 项</span>
              <FieldEditor
                value={item}
                disabled={disabled}
                path={`${path}.${index}`}
                depth={depth + 1}
                onChange={(next) => onChange(value.map((old, i) => (i === index ? next : old)))}
              />
            </div>
          ))}
        </div>
      );
    }
    return <ReadOnly value={value} />;
  }
  if (isObject(value) && depth < 5) {
    const entries = Object.entries(value).filter(([key]) => !INTERNAL_FIELDS.has(key));
    return (
      <div className="grid gap-3">
        {entries.map(([key, item]) =>
          isObject(item) ? (
            // 嵌套对象（比如某个 Agent 的整份产出）用带标题的分组框，和普通字段区分开。
            <fieldset key={key} className="grid gap-3 rounded-md border border-slate-200 p-3">
              <legend className="px-1 text-sm font-semibold text-slate-800">{fieldLabel(key)}</legend>
              <FieldEditor
                value={item}
                disabled={disabled}
                path={`${path}.${key}`}
                depth={depth + 1}
                onChange={(next) => onChange({ ...value, [key]: next })}
              />
            </fieldset>
          ) : (
          <div key={key} className="grid gap-1.5">
            <label htmlFor={`${path}.${key}`} className="flex items-baseline justify-between gap-2 text-sm font-medium text-slate-700">
              {fieldLabel(key)}
              {Array.isArray(item) && item.every((entry) => typeof entry === "string") ? (
                <span className="text-xs font-normal text-slate-400">每行一条</span>
              ) : null}
            </label>
            <FieldEditor
              value={item}
              disabled={disabled}
              path={`${path}.${key}`}
              depth={depth + 1}
              onChange={(next) => onChange({ ...value, [key]: next })}
            />
          </div>
          ),
        )}
      </div>
    );
  }
  return <ReadOnly value={value} />;
}

/** 字符串数组按“每行一条”编辑；编辑中保留空行，失焦或提交时才去掉。 */
function LinesEditor({
  id,
  items,
  disabled,
  onChange,
}: {
  id: string;
  items: string[];
  disabled: boolean;
  onChange: (value: Json) => void;
}) {
  const [text, setText] = useState(() => items.join("\n"));
  return (
    <textarea
      id={id}
      value={text}
      rows={Math.min(8, Math.max(2, text.split("\n").length + 1))}
      disabled={disabled}
      onChange={(event) => {
        setText(event.target.value);
        onChange(
          event.target.value
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean),
        );
      }}
      className="w-full resize-y rounded-md border border-slate-200 px-3 py-2 text-sm leading-6 outline-none focus:border-indigo-500 disabled:bg-slate-50"
    />
  );
}

function ReadOnly({ value }: { value: Json }) {
  if (value === null) return <span className="text-sm text-slate-400">—</span>;
  return <p className="whitespace-pre-wrap text-sm text-slate-600">{Array.isArray(value) ? value.map(String).join("、") : String(value)}</p>;
}

/** 只恢复同一份产出上的修改；产出变了或内容损坏就不用旧草稿。 */
function readDraft(storageKey: string, original: Json): Json | undefined {
  const raw = safeStorage(() => sessionStorage.getItem(storageKey));
  if (!raw) return undefined;
  try {
    const data = JSON.parse(raw) as { original?: Json; draft?: Json };
    return data.draft !== undefined && JSON.stringify(data.original) === JSON.stringify(original) ? data.draft : undefined;
  } catch {
    return undefined;
  }
}

function isObject(value: unknown): value is { [key: string]: Json } {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toJson(value: unknown): Json {
  try {
    return JSON.parse(JSON.stringify(value ?? {})) as Json;
  } catch {
    return {};
  }
}
