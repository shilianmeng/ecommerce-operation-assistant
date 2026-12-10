import { CircleDollarSign, ExternalLink } from "lucide-react";
import Link from "next/link";

import type { ProductDetail } from "@/types";

import { platformLabels } from "../_lib/product-detail";

/* 商品详情页的展示组件（common），从 page.tsx 拆出。 */

/** 商品资料卡：基础页先看结果，编辑表单放到抽屉里。 */
export function ProductInfoCard({
  product,
  storeName,
  editHref,
}: {
  product: ProductDetail;
  storeName: string | null;
  editHref: string | null;
}) {
  const rows: Array<{ label: string; value: string | null; missing?: string }> = [
    { label: "店铺", value: storeName, missing: "未绑定" },
    { label: "平台", value: platformLabels[product.platform] ?? product.platform },
    { label: "类目", value: product.category },
    { label: "售价", value: product.price ? `¥${product.price}` : null },
    { label: "成本", value: product.cost ? `¥${product.cost}` : null },
    { label: "目标人群", value: product.target_audience },
    { label: "平台 ID", value: product.external_product_id, missing: "待补" },
  ];
  return (
    <section className="h-fit rounded-md border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-slate-950">商品资料</h3>
        {editHref ? (
          <Link href={editHref} scroll={false} className="btn-secondary">
            编辑
          </Link>
        ) : null}
      </div>
      <dl className="mt-4 grid grid-cols-[72px_1fr] gap-x-3 gap-y-2 text-sm">
        {rows.map((row) => (
          <div key={row.label} className="contents">
            <dt className="text-slate-500">{row.label}</dt>
            <dd className={row.value ? "break-all text-slate-900" : row.missing ? "text-amber-800" : "text-slate-400"}>
              {row.value ?? row.missing ?? "-"}
            </dd>
          </div>
        ))}
        <dt className="text-slate-500">卖点</dt>
        <dd className="flex flex-wrap gap-1.5">
          {product.selling_points.length === 0 ? (
            <span className="text-amber-800">待补</span>
          ) : (
            product.selling_points.map((point) => (
              <span key={point} className="rounded bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700">
                {point}
              </span>
            ))
          )}
        </dd>
        <dt className="text-slate-500">商品链接</dt>
        <dd className="min-w-0">
          {product.product_url ? (
            <a href={product.product_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sky-700 hover:text-sky-900">
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              打开
            </a>
          ) : (
            <span className="text-slate-400">-</span>
          )}
        </dd>
      </dl>
    </section>
  );
}

/** 渲染 DiagnosisList 组件，集中展示商品诊断列表所需的数据、状态和操作入口。 */
export function DiagnosisList({
  title,
  items,
  accent = false,
}: {
  title: string;
  items: string[];
  accent?: boolean;
}) {
  return (
    <div className="rounded-md border border-slate-200 p-4">
      <p className="text-sm font-semibold text-slate-950">{title}</p>
      <div className="mt-3 space-y-2">
        {items.map((item) => (
          <p
            key={item}
            className={`rounded-md px-3 py-2 text-sm leading-6 ${
              accent ? "bg-emerald-50 text-emerald-800" : "bg-slate-50 text-slate-700"
            }`}
          >
            {item}
          </p>
        ))}
      </div>
    </div>
  );
}

/** 渲染 ReviewList 组件，集中展示复盘列表所需的数据、状态和操作入口。 */
export function ReviewList({
  title,
  items,
  accent = false,
}: {
  title: string;
  items: string[];
  accent?: boolean;
}) {
  return (
    <div className="rounded-md border border-slate-200 p-4">
      <p className="text-sm font-semibold text-slate-950">{title}</p>
      <div className="mt-3 space-y-2">
        {items.map((item) => (
          <p
            key={item}
            className={`rounded-md px-3 py-2 text-sm leading-6 ${
              accent ? "bg-amber-50 text-amber-800" : "bg-slate-50 text-slate-700"
            }`}
          >
            {item}
          </p>
        ))}
      </div>
    </div>
  );
}

/** 渲染 StageCard 组件，集中展示阶段卡片所需的数据、状态和操作入口。 */
export function StageCard({
  icon: Icon,
  title,
  detail,
}: {
  icon: typeof CircleDollarSign;
  title: string;
  detail: string;
}) {
  return (
    <div className="rounded-md border border-slate-200 bg-white p-4">
      <div className="flex h-9 w-9 items-center justify-center rounded-md bg-slate-100 text-slate-700">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-sm font-semibold text-slate-950">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-500">{detail}</p>
    </div>
  );
}

/** 渲染 PlanField 组件，集中展示方案字段所需的数据、状态和操作入口。 */
export function PlanField({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className={`rounded-md px-3 py-2 ${highlight ? "bg-emerald-50" : "bg-slate-50"}`}>
      <p className={`text-xs font-medium ${highlight ? "text-emerald-700" : "text-slate-500"}`}>
        {label}
      </p>
      <p className="mt-1 text-sm leading-6 text-slate-800">{value || "-"}</p>
    </div>
  );
}
