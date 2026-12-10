import { Brain, ImageIcon, Megaphone, Video } from "lucide-react";

import { DiagnosisEditForm } from "@/components/diagnosis-edit-form";

import { DiagnosisList, StageCard } from "../common";
import type { ProductTabProps } from "../../_lib/product-detail";

/** 「diagnosis」页签：从商品详情页拆出，只在这个页签打开时计算它需要的数据。 */
export function DiagnosisTab({ product, canEdit }: ProductTabProps) {
  const latestDiagnosis = product.diagnoses[0];
  return (
    <section className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="rounded-md border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold">商品诊断</h2>
            <p className="mt-1 text-sm text-slate-500">
              基于商品信息和竞品样本生成定位、价格带、痛点和动作建议
            </p>
          </div>
          {canEdit ? (
            <form action={`/products/${product.id}/diagnoses/generate`} method="post" data-pending-text="正在生成诊断，通常需要 20–60 秒，请不要关闭页面…">
              <button
                type="submit"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                <Brain className="h-4 w-4" aria-hidden="true" />
                生成诊断
              </button>
            </form>
          ) : null}
        </div>

        {latestDiagnosis ? (
          <div className="mt-5 grid gap-4">
            <div className="rounded-md border border-emerald-100 bg-emerald-50 p-4">
              <p className="text-xs font-medium text-emerald-700">定位判断</p>
              <p className="mt-2 text-sm leading-6 text-slate-800">{latestDiagnosis.positioning}</p>
            </div>

            <div className="rounded-md border border-slate-200 p-4">
              <p className="text-xs font-medium text-slate-500">价格带判断</p>
              <p className="mt-2 text-sm leading-6 text-slate-800">{latestDiagnosis.price_band}</p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <DiagnosisList title="用户痛点" items={latestDiagnosis.pain_points} />
              <DiagnosisList title="卖点判断" items={latestDiagnosis.selling_point_analysis} />
              <DiagnosisList title="风险点" items={latestDiagnosis.risks} />
              <DiagnosisList title="下一步建议" items={latestDiagnosis.recommendations} accent />
            </div>

            {canEdit ? (
              <details className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
                <summary className="cursor-pointer text-sm font-medium text-slate-700">
                  编辑诊断
                </summary>
                <DiagnosisEditForm productId={product.id} diagnosis={latestDiagnosis} />
              </details>
            ) : null}
          </div>
        ) : (
          <div className="mt-5 rounded-md border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-sm text-slate-500">
            还没有诊断报告。建议补充至少 1-3 个竞品后生成第一版诊断。
          </div>
        )}
      </div>

      <div className="grid gap-4">
      <div className="rounded-md border border-slate-200 bg-white p-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-md bg-emerald-100 text-emerald-700">
          <ImageIcon className="h-4 w-4" aria-hidden="true" />
        </div>
        <h3 className="mt-4 text-sm font-semibold text-slate-950">主图方案</h3>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          根据诊断结果生成可交给设计执行的画面方向
        </p>
        {canEdit ? (
          <form action={`/products/${product.id}/creative-plans/main-images/generate`} method="post" data-pending-text="正在生成主图方案，通常需要 20–60 秒，请不要关闭页面…">
            <button
              type="submit"
              className="mt-4 inline-flex h-9 w-full items-center justify-center gap-2 rounded-md bg-indigo-600 px-3 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
              生成主图
            </button>
          </form>
        ) : null}
      </div>
      <div className="rounded-md border border-slate-200 bg-white p-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-md bg-violet-100 text-violet-700">
          <Video className="h-4 w-4" aria-hidden="true" />
        </div>
        <h3 className="mt-4 text-sm font-semibold text-slate-950">短视频脚本</h3>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          生成开头钩子、镜头分镜、口播和转化引导
        </p>
        {canEdit ? (
          <form action={`/products/${product.id}/creative-plans/video-scripts/generate`} method="post" data-pending-text="正在生成视频脚本，通常需要 20–60 秒，请不要关闭页面…">
            <button
              type="submit"
              className="mt-4 inline-flex h-9 w-full items-center justify-center gap-2 rounded-md bg-indigo-600 px-3 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              <Video className="h-3.5 w-3.5" aria-hidden="true" />
              生成脚本
            </button>
          </form>
        ) : null}
      </div>
      <StageCard
        icon={Megaphone}
        title="投放复盘"
        detail="录入曝光、点击、转化、ROI 后判断下一步动作"
      />
      </div>
    </section>
  );
}
