import { RefreshCw } from "lucide-react";

import type { GenerationJob } from "@/types";

import type { ProductTabKey } from "../_lib/product-detail";

/* 商品详情页的展示组件（jobs），从 page.tsx 拆出。 */

/** 渲染 GenerationJobSummary 组件，集中展示生成任务任务汇总所需的数据、状态和操作入口。 */
export function GenerationJobSummary({
  activeTab,
  canEdit,
  jobs,
  productId,
}: {
  activeTab: ProductTabKey;
  canEdit: boolean;
  jobs: GenerationJob[];
  productId: number;
}) {
  // 只提示进行中和失败的任务；在“任务”页签里已有完整列表，不再重复显示。
  if (jobs.length === 0 || activeTab === "jobs") {
    return null;
  }

  return (
    <section className="rounded-md border border-slate-200 bg-white px-4 py-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-950">生成任务</h2>
          <p className="mt-1 text-xs text-slate-500">图片和视频在后台生成，完成后页面会自动刷新；全部记录见“任务”页签。</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {jobs.map((job) => (
            <div
              key={job.id}
              className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5"
            >
              <span className="text-xs text-slate-500">{job.kind === "video_asset" ? "视频" : "图片"} #{job.id}</span>
              <JobStatusBadge job={job} />
              {canEdit && job.status === "failed" ? (
                <form action={`/products/${productId}/generation-jobs/${job.id}/retry`} method="post">
                  <input type="hidden" name="tab" value={activeTab} />
                  <button
                    type="submit"
                    className="h-6 rounded-md bg-indigo-600 px-2 text-xs font-medium text-white hover:bg-indigo-700"
                  >
                    重试
                  </button>
                </form>
              ) : canEdit && (job.status === "pending" || job.status === "running") ? (
                <form action={`/products/${productId}/generation-jobs/${job.id}/cancel`} method="post">
                  <input type="hidden" name="tab" value={activeTab} />
                  <button
                    type="submit"
                    className="h-6 rounded-md border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    取消
                  </button>
                </form>
              ) : null}
            </div>
          ))}
        </div>
      </div>
      {jobs.some((job) => job.status === "failed" && job.error) ? (
        <div className="mt-3 grid gap-2">
          {jobs
            .filter((job) => job.status === "failed" && job.error)
            .map((job) => (
              <JobError key={job.id} job={job} />
            ))}
        </div>
      ) : null}
    </section>
  );
}

/** 渲染 JobStatusBadge 组件，集中展示任务状态状态徽标所需的数据、状态和操作入口。 */
export function JobStatusBadge({ job }: { job: GenerationJob | undefined }) {
  if (!job) {
    return null;
  }

  const statusLabels: Record<GenerationJob["status"], string> = {
    pending: "排队中",
    running: "生成中",
    succeeded: "已完成",
    failed: "失败",
    cancelled: "已取消",
  };
  const tone: Record<GenerationJob["status"], string> = {
    pending: "bg-slate-100 text-slate-600",
    running: "bg-amber-50 text-amber-700",
    succeeded: "bg-emerald-50 text-emerald-700",
    failed: "bg-rose-50 text-rose-700",
    cancelled: "bg-slate-100 text-slate-500",
  };

  return (
    <span
      className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-md px-2.5 text-xs font-medium ${tone[job.status]}`}
    >
      {job.status === "pending" || job.status === "running" ? (
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
      ) : null}
      {statusLabels[job.status]}
    </span>
  );
}

/** 渲染 LinkParseTaskStatusBadge 组件，集中展示链接解析任务状态状态徽标所需的数据、状态和操作入口。 */
export function LinkParseTaskStatusBadge({ status }: { status: string }) {
  const statusLabels: Record<string, string> = {
    pending: "等待中",
    running: "执行中",
    succeeded: "成功",
    failed: "失败",
  };
  const tone: Record<string, string> = {
    pending: "bg-amber-50 text-amber-700",
    running: "bg-sky-50 text-sky-700",
    succeeded: "bg-emerald-50 text-emerald-700",
    failed: "bg-rose-50 text-rose-700",
  };

  return (
    <span className={`w-fit rounded-md px-2 py-1 text-xs font-medium ${tone[status] ?? "bg-slate-100 text-slate-600"}`}>
      {statusLabels[status] ?? status}
    </span>
  );
}

/** 渲染 JobError 组件，集中展示任务错误所需的数据、状态和操作入口。 */
export function JobError({ job }: { job: GenerationJob | undefined }) {
  if (!job || job.status !== "failed" || !job.error) {
    return null;
  }

  return (
    <div className="mt-3 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs leading-5 text-rose-700">
      {job.error}
    </div>
  );
}
