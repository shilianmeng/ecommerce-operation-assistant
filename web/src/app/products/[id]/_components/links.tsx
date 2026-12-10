import { ExternalLink } from "lucide-react";

import type { PerformanceRecord, PromotionLink } from "@/types";

import { InsightMetric } from "./competitors";
import { buildPromotionLinkAttribution, formatInteger, formatNumberDecimal, formatNumberMoney, formatNumberPercent, promotionLinkTypeLabel, shortPromotionLinkUrl } from "../_lib/product-detail";

/* 商品详情页的展示组件（links），从 page.tsx 拆出。 */

/** 渲染 PromotionLinkCreateForm 组件，集中展示推广链接创建表单所需的数据、状态和操作入口。 */
export function PromotionLinkCreateForm({ canEdit, productId }: { canEdit: boolean; productId: number }) {
  if (!canEdit) {
    return (
      <div>
        <h2 className="text-base font-semibold text-slate-950">手动添加链接</h2>
        <p className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          当前账号为只读权限，不能添加推荐链接。
        </p>
      </div>
    );
  }

  return (
    <form action={`/products/${productId}/promotion-links/create`} method="post" className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-md bg-sky-600 text-white">
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-slate-950">手动添加链接</h2>
          <p className="text-sm text-slate-500">保存平台商品链接、达人链接或活动页链接</p>
        </div>
      </div>

      <label className="block">
        <span className="text-sm font-medium text-slate-700">链接名称</span>
        <input
          name="label"
          required
          className="mt-2 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-950 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
          placeholder="例如：6月短视频A组链接"
        />
      </label>

      <label className="block">
        <span className="text-sm font-medium text-slate-700">URL</span>
        <input
          name="url"
          required
          type="url"
          className="mt-2 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-950 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
          placeholder="https://..."
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-sm font-medium text-slate-700">类型</span>
          <select
            name="link_type"
            defaultValue="landing"
            className="mt-2 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-950 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
          >
            <option value="landing">承接页</option>
            <option value="tracking">投放追踪</option>
            <option value="affiliate">达人/分销</option>
            <option value="activity">活动页</option>
          </select>
        </label>

        <label className="block">
          <span className="text-sm font-medium text-slate-700">场景</span>
          <input
            name="scenario"
            className="mt-2 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-950 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
            placeholder="短视频投放"
          />
        </label>
      </div>

      <label className="block">
        <span className="text-sm font-medium text-slate-700">备注</span>
        <textarea
          name="note"
          rows={3}
          className="mt-2 w-full resize-y rounded-md border border-slate-200 bg-white px-3 py-3 text-sm text-slate-950 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
          placeholder="记录链接来源、投放人群、素材版本或活动周期"
        />
      </label>

      <button
        type="submit"
        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700"
      >
        <ExternalLink className="h-4 w-4" aria-hidden="true" />
        保存链接
      </button>
    </form>
  );
}

/** 渲染 PromotionLinkAlert 组件，集中展示推广链接提示所需的数据、状态和操作入口。 */
export function PromotionLinkAlert({ status }: { status?: string }) {
  if (status === "generated") {
    return (
      <div className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
        已生成推荐链接。
      </div>
    );
  }

  if (status === "created") {
    return (
      <div className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
        已保存链接。
      </div>
    );
  }

  if (status === "failed") {
    return (
      <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
        链接保存失败，请检查 URL 和字段格式。
      </div>
    );
  }

  return null;
}

/** 渲染 PromotionLinkCard 组件，集中展示推广链接卡片所需的数据、状态和操作入口。 */
export function PromotionLinkCard({ link }: { link: PromotionLink }) {
  const shortUrl = shortPromotionLinkUrl(link.short_code);

  return (
    <div className="rounded-md border border-slate-200 bg-slate-50 px-4 py-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-slate-950">{link.label}</h3>
            <span className="rounded-md bg-white px-2 py-1 text-xs text-slate-600">
              {promotionLinkTypeLabel(link.link_type)}
            </span>
            <span className="rounded-md bg-emerald-50 px-2 py-1 text-xs text-emerald-700">
              {link.status === "active" ? "启用" : link.status}
            </span>
            <span className="rounded-md bg-white px-2 py-1 text-xs text-slate-600">
              短链点击 {formatInteger(link.click_count)}
            </span>
          </div>
          <p className="mt-2 break-all text-xs leading-5 text-slate-500">{link.url}</p>
          {shortUrl ? (
            <p className="mt-2 break-all rounded-md bg-white px-2 py-1 text-xs leading-5 text-sky-700">
              短链：{shortUrl}
            </p>
          ) : null}
          {link.tracking_code ? (
            <p className="mt-2 w-fit rounded-md bg-white px-2 py-1 text-xs text-slate-600">
              tracking_code: {link.tracking_code}
            </p>
          ) : null}
          {link.note ? <p className="mt-2 text-sm leading-6 text-slate-600">{link.note}</p> : null}
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          {shortUrl ? (
            <a
              href={shortUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-8 w-fit items-center gap-1.5 rounded-md bg-indigo-600 px-3 text-xs font-medium text-white hover:bg-indigo-700"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              打开短链
            </a>
          ) : null}
          <a
            href={link.tracking_url || link.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-8 w-fit items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            打开原链
          </a>
        </div>
      </div>
      {link.scenario ? (
        <p className="mt-2 w-fit rounded-md bg-white px-2 py-1 text-xs text-slate-600">
          {link.scenario}
        </p>
      ) : null}
    </div>
  );
}

/** 渲染 PromotionLinkAttributionPanel 组件，集中展示推广链接归因面板所需的数据、状态和操作入口。 */
export function PromotionLinkAttributionPanel({
  links,
  records,
}: {
  links: PromotionLink[];
  records: PerformanceRecord[];
}) {
  const rows = buildPromotionLinkAttribution(links, records);

  if (links.length === 0) {
    return null;
  }

  return (
    <div className="mb-5 rounded-md border border-slate-200 bg-slate-50 p-4">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-950">链接效果归因</h2>
          <p className="mt-1 text-xs text-slate-500">按经营数据中关联的推荐链接汇总点击、成交、花费和 ROI</p>
        </div>
        <span className="w-fit rounded-md bg-white px-2.5 py-1 text-xs text-slate-600">
          {rows.filter((row) => row.recordCount > 0).length} 个有数据
        </span>
      </div>

      <div className="mt-4 grid gap-3">
        {rows.slice(0, 5).map((row) => (
          <div key={row.link.id} className="rounded-md border border-slate-200 bg-white px-3 py-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-950">{row.link.label}</p>
                <p className="mt-1 text-xs text-slate-500">{row.link.scenario || promotionLinkTypeLabel(row.link.link_type)}</p>
              </div>
              <span className="w-fit rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-600">
                {row.recordCount} 条数据
              </span>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-5">
              <InsightMetric label="点击" value={formatInteger(row.clicks)} />
              <InsightMetric label="成交" value={formatInteger(row.conversions)} />
              <InsightMetric label="CTR" value={formatNumberPercent(row.ctr)} />
              <InsightMetric label="花费" value={formatNumberMoney(row.spend)} />
              <InsightMetric label="ROI" value={formatNumberDecimal(row.roi)} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
