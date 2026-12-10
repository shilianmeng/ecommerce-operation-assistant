import { INTERNAL_FIELDS, fieldLabel } from "@/lib/field-labels";

/** 把任务上下文、结果、记忆这类 JSON 按“字段名：内容”展示，代替原始 JSON。 */
export function StructuredView({ value, emptyText = "暂无" }: { value: unknown; emptyText?: string }) {
  if (isEmpty(value)) return <p className="text-sm text-slate-400">{emptyText}</p>;
  return <div className="text-sm leading-6 text-slate-700">{renderValue(value, 0)}</div>;
}

function renderValue(value: unknown, depth: number): React.ReactNode {
  if (value === null || value === undefined || value === "") return <span className="text-slate-400">—</span>;
  if (typeof value === "boolean") return value ? "是" : "否";
  if (typeof value === "string" || typeof value === "number") return <span className="whitespace-pre-wrap">{String(value)}</span>;
  if (Array.isArray(value)) {
    if (value.length === 0) return <span className="text-slate-400">—</span>;
    if (value.every((item) => typeof item !== "object" || item === null)) {
      return (
        <ul className="list-disc space-y-0.5 pl-5">
          {value.map((item, index) => (
            <li key={index} className="whitespace-pre-wrap">{String(item)}</li>
          ))}
        </ul>
      );
    }
    return (
      <div className="grid gap-2">
        {value.map((item, index) => (
          <div key={index} className="rounded-md border border-slate-200 p-3">
            {renderValue(item, depth + 1)}
          </div>
        ))}
      </div>
    );
  }
  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).filter(
      ([key, item]) => !INTERNAL_FIELDS.has(key) && !isEmpty(item),
    );
    if (entries.length === 0) return <span className="text-slate-400">—</span>;
    if (depth > 4) return <span className="text-slate-400">（内容层级过深，已省略）</span>;
    return (
      <dl className="grid gap-2">
        {entries.map(([key, item]) => (
          <div key={key}>
            <dt className="text-xs font-medium text-slate-500">{fieldLabel(key)}</dt>
            <dd className="mt-0.5">{renderValue(item, depth + 1)}</dd>
          </div>
        ))}
      </dl>
    );
  }
  return String(value);
}

function isEmpty(value: unknown): boolean {
  if (value === null || value === undefined || value === "") return true;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === "object") return Object.keys(value as object).length === 0;
  return false;
}
