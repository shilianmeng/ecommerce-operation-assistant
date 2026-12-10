import { ImageIcon } from "lucide-react";

import { CreativePlanStatusActions } from "@/components/creative-plan-status-actions";
import { MainImagePlanEditForm } from "@/components/main-image-plan-edit-form";

import { PlanField } from "../common";
import { JobError, JobStatusBadge } from "../jobs";
import { absoluteMediaUrl, generatedImages, latestJob, planList, planText } from "../../_lib/product-detail";
import type { ProductTabProps } from "../../_lib/product-detail";

/** 「main-images」页签：从商品详情页拆出，只在这个页签打开时计算它需要的数据。 */
export function MainImagesTab({ product, canEdit }: ProductTabProps) {
  const mainImagePlans = product.creative_plans
    .filter((plan) => plan.type === "main_image")
    .sort((a, b) => b.id - a.id)
    .slice(0, 4);
  return (
    <section className="rounded-md border border-slate-200 bg-white p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold">主图方案</h2>
          <p className="mt-1 text-sm text-slate-500">
            先生成能执行的设计方向，后续再接图片生成模型
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-md bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            {mainImagePlans.length > 0 ? `最近 ${mainImagePlans.length} 个方案` : "待生成"}
          </span>
          <form action={`/products/${product.id}/creative-plans/main-images/generate`} method="post" data-pending-text="正在生成主图方案，通常需要 20–60 秒，请不要关闭页面…">
            <button
              type="submit"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              <ImageIcon className="h-4 w-4" aria-hidden="true" />
              生成主图
            </button>
          </form>
        </div>
      </div>

      {mainImagePlans.length === 0 ? (
        <div className="mt-5 rounded-md border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-sm text-slate-500">
          还没有主图方案。建议先生成诊断，再点击右侧“生成主图”。
        </div>
      ) : (
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          {mainImagePlans.map((plan) => (
            <div key={plan.id} className="rounded-md border border-slate-200 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-base font-semibold text-slate-950">{plan.title}</p>
                  <p className="mt-1 text-sm leading-6 text-slate-500">
                    {planText(plan.content, "angle")}
                  </p>
                </div>
                <CreativePlanStatusActions productId={product.id} plan={plan} tab="main-images" canEdit={canEdit} />
              </div>

              <div className="mt-4 grid gap-3">
                <PlanField label="主文案" value={planText(plan.content, "headline")} highlight />
                <PlanField label="副文案" value={planText(plan.content, "sub_headline")} />
                <PlanField label="画面布局" value={planText(plan.content, "layout")} />
                <PlanField label="视觉重点" value={planText(plan.content, "visual_focus")} />
              </div>

              <div className="mt-4">
                <p className="text-xs font-medium text-slate-500">证明点</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {planList(plan.content, "proof_points").map((point) => (
                    <span key={point} className="rounded-md bg-slate-100 px-2.5 py-1 text-xs text-slate-700">
                      {point}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs font-medium text-slate-500">图片草稿</p>
                  <JobStatusBadge job={latestJob(product.generation_jobs, plan.id, "main_image_asset")} />
                  {canEdit ? (
                    <form action={`/products/${product.id}/creative-plans/${plan.id}/images/generate`} method="post" data-pending-text="正在提交图片生成任务…">
                    <button
                      type="submit"
                      className="inline-flex h-8 items-center justify-center gap-2 rounded-md bg-indigo-600 px-3 text-xs font-semibold text-white transition hover:bg-indigo-600"
                    >
                      <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      生成图片草稿
                    </button>
                    </form>
                  ) : null}
                </div>
                {generatedImages(plan.content).length > 0 ? (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {generatedImages(plan.content).map((image) => (
                      <a
                        key={image.url}
                        href={absoluteMediaUrl(image.url)}
                        target="_blank"
                        rel="noreferrer"
                        className="group overflow-hidden rounded-md border border-slate-200 bg-slate-50"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={absoluteMediaUrl(image.url)}
                          alt={`${plan.title} 图片草稿`}
                          className="aspect-square w-full object-cover transition group-hover:scale-[1.02]"
                        />
                        <div className="px-3 py-2 text-xs text-slate-500">
                          {image.model || "image model"} · {image.size || "image"}
                        </div>
                      </a>
                    ))}
                  </div>
                ) : (
                  <div className="mt-3 rounded-md border border-dashed border-slate-300 bg-slate-50 px-3 py-6 text-center text-sm text-slate-500">
                    还没有图片草稿。确认提示词后可先生成 1 张测试图。
                  </div>
                )}
                <JobError job={latestJob(product.generation_jobs, plan.id, "main_image_asset")} />
              </div>

              {canEdit ? (
                <details className="mt-4 rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
                <summary className="cursor-pointer text-sm font-medium text-slate-700">
                  编辑方案
                </summary>
                  <MainImagePlanEditForm productId={product.id} plan={plan} />
                </details>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
