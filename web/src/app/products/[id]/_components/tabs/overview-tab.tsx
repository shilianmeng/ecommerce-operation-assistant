import { LinkIcon } from "lucide-react";
import Link from "next/link";

import { PlatformMappingPanel } from "@/components/platform-mapping-panel";
import { SkuInventoryPanel } from "@/components/sku-inventory-forms";
import { Notice } from "@/components/ui/notice";

import { ProductInfoCard } from "../common";
import { CompetitorImportAlert, CompetitorInsightsPanel, CompetitorMonitorPanel } from "../competitors";
import { buildCompetitorInsights, platformLabels } from "../../_lib/product-detail";
import type { ProductTabProps } from "../../_lib/product-detail";

/** 「overview」页签：从商品详情页拆出，只在这个页签打开时计算它需要的数据。 */
export function OverviewTab({ product, stores, canEdit, resolvedSearchParams, storeName, overviewHref }: ProductTabProps) {
  const priceSpread =
    product.competitors.length > 0
      ? product.competitors
          .map((competitor) => Number(competitor.price))
          .filter((price) => Number.isFinite(price) && price > 0)
      : [];
  const competitorInsights = buildCompetitorInsights(product.competitors, product.price);
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-950">商品&竞品</h2>
          <p className="mt-1 text-sm text-slate-500">商品资料、SKU 库存、平台映射和竞品样本</p>
        </div>
        {canEdit ? (
          <div className="flex flex-wrap gap-2">
            <Link href={`${overviewHref}&drawer=competitor-url`} scroll={false} className="btn-primary">
              链接解析竞品
            </Link>
            <Link href={`${overviewHref}&drawer=competitor`} scroll={false} className="btn-secondary">
              手动添加竞品
            </Link>
            <Link href={`${overviewHref}&drawer=sku`} scroll={false} className="btn-secondary">
              新建 SKU
            </Link>
          </div>
        ) : null}
      </div>

      {resolvedSearchParams?.product === "saved" ? <Notice tone="success">商品信息已保存。</Notice> : null}

      <div className="grid gap-6 xl:grid-cols-[340px_1fr]">
        <ProductInfoCard
          product={product}
          storeName={storeName}
          editHref={canEdit ? `${overviewHref}&drawer=edit` : null}
        />

        <div id="sku-inventory" className="grid min-w-0 scroll-mt-28 gap-6">
        <SkuInventoryPanel
          productId={product.id}
          skus={product.skus ?? []}
          skuStatus={resolvedSearchParams?.sku}
          failedSkuId={resolvedSearchParams?.sku === "update_failed" ? Number(resolvedSearchParams?.sku_id) : undefined}
          failedInventorySkuId={resolvedSearchParams?.inventory === "failed" ? Number(resolvedSearchParams?.sku_id) : undefined}
          inventoryAction={resolvedSearchParams?.inventory_action}
          inventoryStatus={resolvedSearchParams?.inventory}
          canEdit={canEdit}
        />
        <div id="platform-mapping" className="scroll-mt-48">
        <PlatformMappingPanel
          productId={product.id}
          productPlatform={product.platform}
          productStoreId={product.store_id}
          stores={stores}
          skus={product.skus ?? []}
          mappings={product.platform_mappings ?? []}
          mappingStatus={resolvedSearchParams?.mapping}
          canEdit={canEdit}
        />
        </div>
        <div className="rounded-md border border-slate-200 bg-white p-6">
        <CompetitorImportAlert
          competitorStatus={resolvedSearchParams?.competitor}
          importStatus={resolvedSearchParams?.competitor_import}
        />
        <CompetitorInsightsPanel insights={competitorInsights} />
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">竞品列表</h2>
            <p className="mt-1 text-sm text-slate-500">先把市场参照物摆上桌面，后续分析才有抓手</p>
          </div>
          <span className="rounded-md bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            {priceSpread.length > 0
              ? `价格样本 ${Math.min(...priceSpread)}-${Math.max(...priceSpread)}`
              : "待补充价格"}
          </span>
        </div>

        <div className="mt-5 overflow-hidden rounded-md border border-slate-200">
          <div className="grid grid-cols-[1.2fr_0.7fr_0.6fr_1.1fr_1fr] bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-500">
            <span>竞品</span>
            <span>平台</span>
            <span>售价</span>
            <span>标题</span>
            <span>卖点</span>
          </div>

          {product.competitors.length === 0 ? (
            <div className="px-4 py-12 text-center text-sm text-slate-500">
              还没有竞品。建议先录入 3 个同价位或同类目爆款。
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {product.competitors.map((competitor) => (
                <div
                  key={competitor.id}
                  className="grid min-h-16 grid-cols-[1.2fr_0.7fr_0.6fr_1.1fr_1fr] items-center px-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-medium text-slate-950">{competitor.name}</p>
                    {competitor.url ? (
                      <a
                        href={competitor.url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-xs text-sky-700 hover:text-sky-900"
                      >
                        <LinkIcon className="h-3 w-3" aria-hidden="true" />
                        查看链接
                      </a>
                    ) : (
                      <p className="mt-1 text-xs text-slate-400">未填链接</p>
                    )}
                  </div>
                  <span className="text-slate-600">{platformLabels[competitor.platform]}</span>
                  <span className="font-medium text-slate-800">
                    {competitor.price ? `¥${competitor.price}` : "-"}
                  </span>
                  <span className="line-clamp-2 text-slate-600">{competitor.title ?? "-"}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {competitor.selling_points.slice(0, 3).map((point) => (
                      <span key={point} className="rounded-md bg-sky-50 px-2 py-1 text-xs text-sky-700">
                        {point}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <CompetitorMonitorPanel
          competitors={product.competitors}
          monitors={product.competitor_monitors ?? []}
          productId={product.id}
          canEdit={canEdit}
        />
        </div>
        </div>
      </div>
    </section>
  );
}
