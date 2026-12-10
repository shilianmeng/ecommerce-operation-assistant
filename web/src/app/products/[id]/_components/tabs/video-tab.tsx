import { Video } from "lucide-react";

import { CreativePlanStatusActions } from "@/components/creative-plan-status-actions";
import { VideoScriptEditForm } from "@/components/video-script-edit-form";
import { FormDraftKeeper } from "@/components/ui/form-draft-keeper";

import { PlanField } from "../common";
import { JobError, JobStatusBadge } from "../jobs";
import { absoluteMediaUrl, generatedVideos, latestJob, planList, planScenes, planText, planValue } from "../../_lib/product-detail";
import type { ProductTabProps } from "../../_lib/product-detail";

/** 「video」页签：从商品详情页拆出，只在这个页签打开时计算它需要的数据。 */
export function VideoTab({ product, canEdit, resolvedSearchParams }: ProductTabProps) {
  const editingId = resolvedSearchParams?.edit;
  const editFailed = resolvedSearchParams?.notice_tone === "error";
  const videoScripts = product.creative_plans
    .filter((plan) => plan.type === "video_script")
    .sort((a, b) => b.id - a.id)
    .slice(0, 3);
  return (
    <section className="rounded-md border border-slate-200 bg-white p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold">短视频脚本</h2>
          <p className="mt-1 text-sm text-slate-500">
            先生成可拍摄脚本，后续再接视频生成或达人协作流程
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-md bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            {videoScripts.length > 0 ? `最近 ${videoScripts.length} 条脚本` : "待生成"}
          </span>
          <form action={`/products/${product.id}/creative-plans/video-scripts/generate`} method="post" data-pending-text="正在生成视频脚本，通常需要 20–60 秒，请不要关闭页面…">
            <button
              type="submit"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              <Video className="h-4 w-4" aria-hidden="true" />
              生成脚本
            </button>
          </form>
        </div>
      </div>

      {videoScripts.length === 0 ? (
        <div className="mt-5 rounded-md border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-sm text-slate-500">
          还没有短视频脚本。建议先有诊断和主图方向后再生成。
        </div>
      ) : (
        <div className="mt-5 grid gap-4">
          {videoScripts.map((script) => (
            <div key={script.id} className="min-w-0 rounded-md border border-slate-200 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-base font-semibold text-slate-950">{script.title}</p>
                  <p className="mt-1 text-sm leading-6 text-slate-500">
                    {planText(script.content, "angle")}
                  </p>
                </div>
                <div className="grid gap-2">
                  <span className="w-fit rounded-md bg-violet-50 px-2 py-1 text-xs text-violet-700">
                    {planValue(script.content, "duration_seconds")}s
                  </span>
                  <CreativePlanStatusActions productId={product.id} plan={script} tab="video" canEdit={canEdit} />
                </div>
              </div>

              <div className="mt-4 rounded-md bg-violet-50 px-3 py-2">
                <p className="text-xs font-medium text-violet-700">开头钩子</p>
                <p className="mt-1 text-sm leading-6 text-slate-800">
                  {planText(script.content, "hook")}
                </p>
              </div>

              <div className="mt-4 overflow-hidden rounded-md border border-slate-200">
                <div className="grid grid-cols-[64px_minmax(0,1fr)_minmax(0,1fr)] sm:grid-cols-[90px_minmax(0,1fr)_minmax(0,1fr)] bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-500">
                  <span>镜头</span>
                  <span>画面</span>
                  <span>口播</span>
                </div>
                <div className="divide-y divide-slate-200">
                  {planScenes(script.content).map((scene) => (
                    <div
                      key={`${script.id}-${scene.shot}`}
                      className="grid grid-cols-[64px_minmax(0,1fr)_minmax(0,1fr)] sm:grid-cols-[90px_minmax(0,1fr)_minmax(0,1fr)] gap-3 px-3 py-3 text-sm leading-6"
                    >
                      <span className="font-medium text-slate-700">{scene.shot}</span>
                      <span className="text-slate-600">{scene.visual}</span>
                      <span className="text-slate-800">{scene.voiceover}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs font-medium text-slate-500">视频草稿</p>
                  <JobStatusBadge job={latestJob(product.generation_jobs, script.id, "video_asset")} />
                  {canEdit ? (
                    <form action={`/products/${product.id}/creative-plans/${script.id}/videos/generate`} method="post" data-pending-text="正在提交视频生成任务…">
                    <button
                      type="submit"
                      className="inline-flex h-8 items-center justify-center gap-2 rounded-md bg-violet-600 px-3 text-xs font-semibold text-white transition hover:bg-violet-700"
                    >
                      <Video className="h-3.5 w-3.5" aria-hidden="true" />
                      生成视频草稿
                    </button>
                    </form>
                  ) : null}
                </div>
                {generatedVideos(script.content).length > 0 ? (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {generatedVideos(script.content).map((video) => (
                      <div
                        key={video.url}
                        className="overflow-hidden rounded-md border border-slate-200 bg-slate-50"
                      >
                        <video
                          src={absoluteMediaUrl(video.url)}
                          controls
                          className="aspect-video w-full bg-black object-contain"
                        />
                        <div className="px-3 py-2 text-xs text-slate-500">
                          {video.model || "video model"} · {video.size || "video"} · {video.duration || "-"}s
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-3 rounded-md border border-dashed border-slate-300 bg-slate-50 px-3 py-5 text-center text-sm text-slate-500">
                    还没有视频草稿。确认脚本后可先生成 1 条测试视频。
                  </div>
                )}
                <JobError job={latestJob(product.generation_jobs, script.id, "video_asset")} />
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-[1fr_220px]">
                <div>
                  <p className="text-xs font-medium text-slate-500">卖点证明</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {planList(script.content, "selling_point_proof").map((point) => (
                      <span key={point} className="rounded-md bg-slate-100 px-2.5 py-1 text-xs text-slate-700">
                        {point}
                      </span>
                    ))}
                  </div>
                </div>
                <PlanField label="转化引导" value={planText(script.content, "cta")} highlight />
              </div>

              {canEdit ? (
                <details
                  open={editingId === String(script.id) || undefined}
                  className="mt-4 min-w-0 rounded-md border border-slate-200 bg-slate-50 px-3 py-2"
                >
                <summary className="cursor-pointer text-sm font-medium text-slate-700">
                  编辑脚本
                </summary>
                  <FormDraftKeeper
                    storageKey={`video-script:${product.id}:${script.id}`}
                    restore={editFailed && editingId === String(script.id)}
                  >
                    <VideoScriptEditForm productId={product.id} script={script} />
                  </FormDraftKeeper>
                </details>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
