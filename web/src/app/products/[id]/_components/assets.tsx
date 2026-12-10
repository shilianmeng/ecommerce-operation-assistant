import { ExternalLink } from "lucide-react";

import type { GeneratedAsset, PerformanceRecord } from "@/types";

import { InsightMetric } from "./competitors";
import { absoluteMediaUrl, assetScaleAction, bestAssetRecommendation, buildAssetAttribution, formatInteger, formatNumberDecimal, formatNumberMoney, formatNumberPercent } from "../_lib/product-detail";

/* 商品详情页的展示组件（assets），从 page.tsx 拆出。 */

/** 渲染 AssetsSyncAlert 组件，集中展示素材sync提示所需的数据、状态和操作入口。 */
export function AssetsSyncAlert({ status }: { status?: string }) {
  if (status === "synced") {
    return (
      <div className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
        已同步历史素材到独立资产表。
      </div>
    );
  }

  if (status === "sync_failed") {
    return (
      <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
        历史素材同步失败，请稍后重试。
      </div>
    );
  }

  return null;
}

/** 渲染 AssetAttributionPanel 组件，集中展示素材归因面板所需的数据、状态和操作入口。 */
export function AssetAttributionPanel({
  assets,
  records,
}: {
  assets: GeneratedAsset[];
  records: PerformanceRecord[];
}) {
  const rows = buildAssetAttribution(assets, records);

  if (assets.length === 0) {
    return null;
  }

  return (
    <div className="mb-5 rounded-md border border-slate-200 bg-slate-50 p-4">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-950">素材效果归因</h2>
          <p className="mt-1 text-xs text-slate-500">按经营数据中关联的生成素材汇总点击、成交、CTR 和 ROI</p>
        </div>
        <span className="w-fit rounded-md bg-white px-2.5 py-1 text-xs text-slate-600">
          {rows.filter((row) => row.recordCount > 0).length} 个有数据
        </span>
      </div>

      <div className="mt-4 grid gap-3">
        {rows.slice(0, 5).map((row) => (
          <div key={row.asset.id} className="rounded-md border border-slate-200 bg-white px-3 py-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-950">{row.asset.title || "生成素材"}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {row.asset.asset_type === "video" ? "视频" : "图片"} · {row.asset.model || "model"}
                </p>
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

/** 渲染 AssetScaleRecommendationPanel 组件，集中展示素材scale建议面板所需的数据、状态和操作入口。 */
export function AssetScaleRecommendationPanel({
  assets,
  records,
}: {
  assets: GeneratedAsset[];
  records: PerformanceRecord[];
}) {
  const recommendation = bestAssetRecommendation(assets, records);

  if (!recommendation) {
    return null;
  }

  const action = assetScaleAction(recommendation);

  return (
    <div className="mb-5 rounded-md border border-amber-100 bg-amber-50 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-medium text-amber-700">素材放量建议</p>
          <h2 className="mt-1 text-sm font-semibold text-slate-950">
            {recommendation.asset.title || "生成素材"}
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-700">{action}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="rounded-md bg-white px-2 py-1 text-xs text-slate-700">
              CTR {formatNumberPercent(recommendation.ctr)}
            </span>
            <span className="rounded-md bg-white px-2 py-1 text-xs text-slate-700">
              ROI {formatNumberDecimal(recommendation.roi)}
            </span>
            <span className="rounded-md bg-white px-2 py-1 text-xs text-slate-700">
              {recommendation.recordCount} 条数据
            </span>
          </div>
        </div>
        <a
          href={absoluteMediaUrl(recommendation.asset.url)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-9 w-fit shrink-0 items-center gap-2 rounded-md bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          查看素材
        </a>
      </div>
    </div>
  );
}
