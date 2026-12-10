
import { AssetAttributionPanel, AssetScaleRecommendationPanel, AssetsSyncAlert } from "../assets";
import { absoluteMediaUrl, assetStatusTone, collectAssetLibrary } from "../../_lib/product-detail";
import type { ProductTabProps } from "../../_lib/product-detail";

/** 「assets」页签：从商品详情页拆出，只在这个页签打开时计算它需要的数据。 */
export function AssetsTab({ product, canEdit, resolvedSearchParams }: ProductTabProps) {
  const assetLibrary = collectAssetLibrary(product.generated_assets, product.creative_plans);
  return (
    <section className="rounded-md border border-slate-200 bg-white p-6">
        <AssetsSyncAlert status={resolvedSearchParams?.assets} />
        <AssetAttributionPanel
          assets={product.generated_assets}
          records={product.performance_records}
        />
        <AssetScaleRecommendationPanel
          assets={product.generated_assets}
          records={product.performance_records}
        />
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold">素材资产库</h2>
          <p className="mt-1 text-sm text-slate-500">
            汇总当前商品已生成的主图和视频草稿，后续可扩展评分、标签、下载和投放引用
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canEdit ? (
            <form action={`/products/${product.id}/assets/sync`} method="post">
            <button
              type="submit"
              className="h-8 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              同步历史素材
            </button>
            </form>
          ) : null}
          <span className="rounded-md bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            {assetLibrary.length} 个素材
          </span>
        </div>
      </div>

      {assetLibrary.length > 0 ? (
        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {assetLibrary.map((asset) => (
            <div key={asset.url} className="overflow-hidden rounded-md border border-slate-200 bg-slate-50">
              {asset.kind === "image" ? (
                <a href={absoluteMediaUrl(asset.url)} target="_blank" rel="noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={absoluteMediaUrl(asset.url)}
                    alt={asset.title}
                    className="aspect-square w-full object-cover"
                  />
                </a>
              ) : (
                <video
                  src={absoluteMediaUrl(asset.url)}
                  controls
                  className="aspect-video w-full bg-black object-contain"
                />
              )}
              <div className="space-y-2 px-3 py-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-950">{asset.title}</p>
                  <span className="rounded-md bg-white px-2 py-1 text-xs text-slate-600">
                    {asset.kind === "image" ? "主图" : "视频"}
                  </span>
                  <span className="rounded-md bg-white px-2 py-1 text-xs text-slate-600">
                    V{asset.assetVersion}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {asset.model || "model"} · {asset.size || "size"}
                  {asset.duration ? ` · ${asset.duration}s` : ""}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {asset.status ? (
                    <span className={`${assetStatusTone(asset.status)} rounded-md px-2 py-1 text-xs`}>
                      {asset.status}
                    </span>
                  ) : null}
                  {asset.rating ? (
                    <span className="rounded-md bg-amber-50 px-2 py-1 text-xs text-amber-700">
                      {asset.rating} 分
                    </span>
                  ) : null}
                  {asset.tags.map((tag) => (
                    <span key={tag} className="rounded-md bg-white px-2 py-1 text-xs text-slate-600">
                      {tag}
                    </span>
                  ))}
                  {asset.usageContexts.map((context) => (
                    <span key={context} className="rounded-md bg-sky-50 px-2 py-1 text-xs text-sky-700">
                      {context}
                    </span>
                  ))}
                </div>
                {asset.note ? <p className="text-xs leading-5 text-slate-500">{asset.note}</p> : null}
                <a
                  href={absoluteMediaUrl(asset.url)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-8 items-center rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  打开素材
                </a>
                <details className="rounded-md border border-slate-200 bg-white px-3 py-2">
                  <summary className="cursor-pointer text-xs font-medium text-slate-700">评价素材</summary>
                  {canEdit ? (
                    <form
                    action={`/products/${product.id}/creative-plans/${asset.planId}/assets/update`}
                    method="post"
                    className="mt-3 grid gap-3"
                  >
                    <input type="hidden" name="url" value={asset.url} />
                    <input type="hidden" name="asset_type" value={asset.kind} />
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="grid gap-1.5">
                        <span className="text-xs font-medium text-slate-500">评分</span>
                        <input
                          name="rating"
                          type="number"
                          min="1"
                          max="5"
                          defaultValue={asset.rating ?? ""}
                          className="h-9 rounded-md border border-slate-200 px-2 text-sm outline-none focus:border-slate-400"
                        />
                      </label>
                      <label className="grid gap-1.5">
                        <span className="text-xs font-medium text-slate-500">状态</span>
                        <select
                          name="status"
                          defaultValue={asset.status || "待评估"}
                          className="h-9 rounded-md border border-slate-200 px-2 text-sm outline-none focus:border-slate-400"
                        >
                          <option value="待评估">待评估</option>
                          <option value="通过">通过</option>
                          <option value="弃用">弃用</option>
                          <option value="复测">复测</option>
                        </select>
                      </label>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="grid gap-1.5">
                        <span className="text-xs font-medium text-slate-500">素材版本</span>
                        <input
                          name="asset_version"
                          type="number"
                          min="1"
                          defaultValue={asset.assetVersion}
                          className="h-9 rounded-md border border-slate-200 px-2 text-sm outline-none focus:border-slate-400"
                        />
                      </label>
                      <label className="grid gap-1.5">
                        <span className="text-xs font-medium text-slate-500">使用场景</span>
                        <input
                          name="usage_contexts"
                          defaultValue={asset.usageContexts.join("，")}
                          className="h-9 rounded-md border border-slate-200 px-2 text-sm outline-none focus:border-slate-400"
                          placeholder="冷启动，人群测试，复测"
                        />
                      </label>
                    </div>
                    <label className="grid gap-1.5">
                      <span className="text-xs font-medium text-slate-500">标签</span>
                      <input
                        name="tags"
                        defaultValue={asset.tags.join("，")}
                        className="h-9 rounded-md border border-slate-200 px-2 text-sm outline-none focus:border-slate-400"
                        placeholder="通勤，控油，高点击潜力"
                      />
                    </label>
                    <label className="grid gap-1.5">
                      <span className="text-xs font-medium text-slate-500">备注</span>
                      <textarea
                        name="note"
                        defaultValue={asset.note}
                        rows={2}
                        className="resize-y rounded-md border border-slate-200 px-2 py-2 text-sm leading-5 outline-none focus:border-slate-400"
                        placeholder="记录适合投放的人群、需要优化的问题或复盘观察"
                      />
                    </label>
                    <button
                      type="submit"
                      className="h-9 w-fit rounded-md bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-700"
                    >
                      保存评价
                    </button>
                    </form>
                  ) : null}
                </details>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-5 rounded-md border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-sm text-slate-500">
          还没有生成素材。可以先到主图或视频 Tab 生成第一批草稿。
        </div>
      )}
    </section>
  );
}
