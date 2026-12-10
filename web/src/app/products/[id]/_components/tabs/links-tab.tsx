import { LinkIcon } from "lucide-react";

import { PromotionLinkAlert, PromotionLinkAttributionPanel, PromotionLinkCard, PromotionLinkCreateForm } from "../links";
import type { ProductTabProps } from "../../_lib/product-detail";

/** 「links」页签：从商品详情页拆出，只在这个页签打开时计算它需要的数据。 */
export function LinksTab({ product, canEdit, resolvedSearchParams }: ProductTabProps) {
  return (
    <section className="grid gap-6 lg:grid-cols-[420px_1fr]">
      <div className="grid gap-6">
        <div className="rounded-md border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-emerald-600 text-white">
              <LinkIcon className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-950">生成推荐链接</h2>
              <p className="text-sm text-slate-500">按商品承接页、短视频投放和主图测试生成链接</p>
            </div>
          </div>
          {canEdit ? (
            <form action={`/products/${product.id}/promotion-links/generate`} method="post" data-pending-text="正在生成推广链接…" className="mt-4">
            <button
              type="submit"
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              <LinkIcon className="h-4 w-4" aria-hidden="true" />
              生成链接
            </button>
            </form>
          ) : null}
        </div>

        <div className="rounded-md border border-slate-200 bg-white p-6">
          <PromotionLinkCreateForm productId={product.id} canEdit={canEdit} />
        </div>
      </div>

      <div className="rounded-md border border-slate-200 bg-white p-6">
        <PromotionLinkAlert status={resolvedSearchParams?.links} />
        <PromotionLinkAttributionPanel
          links={product.promotion_links}
          records={product.performance_records}
        />
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold">推荐链接库</h2>
            <p className="mt-1 text-sm text-slate-500">
              管理商品承接、短视频投放、主图测试和私域转发链接
            </p>
          </div>
          <span className="rounded-md bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            {product.promotion_links.length} 个链接
          </span>
        </div>

        {product.promotion_links.length > 0 ? (
          <div className="mt-5 grid gap-3">
            {product.promotion_links.map((link) => (
              <PromotionLinkCard key={link.id} link={link} />
            ))}
          </div>
        ) : (
          <div className="mt-5 rounded-md border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-sm text-slate-500">
            还没有推荐链接。可以先生成一组系统链接，或手动添加平台推广链接。
          </div>
        )}
      </div>
    </section>
  );
}
