import Link from "next/link";

import { JobStatusBadge, LinkParseTaskStatusBadge } from "../jobs";
import { absoluteMediaUrl, jobResultUrl } from "../../_lib/product-detail";
import type { ProductTabProps } from "../../_lib/product-detail";

/** 「jobs」页签：从商品详情页拆出，只在这个页签打开时计算它需要的数据。 */
export function JobsTab({ product, canEdit }: ProductTabProps) {
  return (
    <section className="rounded-md border border-slate-200 bg-white p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold">生成任务中心</h2>
          <p className="mt-1 text-sm text-slate-500">
            查看当前商品所有图片和视频生成任务，包括状态、结果、错误和重试入口
          </p>
        </div>
        <span className="rounded-md bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
          {product.generation_jobs.length + product.public_link_parse_tasks.length} 个任务
        </span>
      </div>

      {product.generation_jobs.length > 0 ? (
        <div className="mt-5 overflow-hidden rounded-md border border-slate-200">
          <div className="grid grid-cols-[80px_90px_110px_1fr_170px] bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-500">
            <span>ID</span>
            <span>类型</span>
            <span>状态</span>
            <span>结果 / 错误</span>
            <span>操作</span>
          </div>
          <div className="divide-y divide-slate-200">
            {product.generation_jobs.map((job) => (
              <div
                key={job.id}
                className="grid grid-cols-[80px_90px_110px_1fr_170px] items-center gap-3 px-3 py-3 text-sm"
              >
                <span className="font-medium text-slate-700">#{job.id}</span>
                <span className="text-slate-600">{job.kind === "video_asset" ? "视频" : "图片"}</span>
                <JobStatusBadge job={job} />
                <div className="min-w-0">
                  {job.status === "succeeded" && jobResultUrl(job) ? (
                    <a
                      href={absoluteMediaUrl(jobResultUrl(job) || "")}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sky-700 hover:text-sky-900"
                    >
                      打开生成结果
                    </a>
                  ) : job.error ? (
                    <p className="line-clamp-2 text-xs leading-5 text-rose-700">{job.error}</p>
                  ) : (
                    <p className="text-xs text-slate-500">
                      {job.started_at ? `开始于 ${job.started_at}` : "等待后台执行"}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/products/${product.id}/generation-jobs/${job.id}`}
                    className="inline-flex h-8 items-center rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    详情
                  </Link>
                  {canEdit && job.status === "failed" ? (
                    <form action={`/products/${product.id}/generation-jobs/${job.id}/retry`} method="post">
                      <input type="hidden" name="tab" value="jobs" />
                      <button
                        type="submit"
                        className="h-8 rounded-md bg-indigo-600 px-3 text-xs font-medium text-white hover:bg-indigo-700"
                      >
                        重试
                      </button>
                    </form>
                  ) : canEdit && (job.status === "pending" || job.status === "running") ? (
                    <form action={`/products/${product.id}/generation-jobs/${job.id}/cancel`} method="post">
                      <input type="hidden" name="tab" value="jobs" />
                      <button
                        type="submit"
                        className="h-8 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        取消
                      </button>
                    </form>
                  ) : (
                    <span className="text-xs text-slate-400">-</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-5 rounded-md border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-sm text-slate-500">
          还没有生成任务。可以先到主图或视频 Tab 创建第一条生成任务。
        </div>
      )}

      <div className="mt-6 border-t border-slate-200 pt-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-950">公开链接解析任务</h3>
            <p className="mt-1 text-sm text-slate-500">用于把用户提交的公开商品页异步解析成竞品档案</p>
          </div>
          <span className="rounded-md bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            {product.public_link_parse_tasks.length} 个任务
          </span>
        </div>

        {product.public_link_parse_tasks.length > 0 ? (
          <div className="mt-4 overflow-hidden rounded-md border border-slate-200">
            <div className="grid grid-cols-[80px_110px_1fr_1.2fr] bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-500">
              <span>ID</span>
              <span>状态</span>
              <span>链接</span>
              <span>结果 / 错误</span>
            </div>
            <div className="divide-y divide-slate-200">
              {product.public_link_parse_tasks.map((task) => (
                <div
                  key={task.id}
                  className="grid grid-cols-[80px_110px_1fr_1.2fr] items-center gap-3 px-3 py-3 text-sm"
                >
                  <span className="font-medium text-slate-700">#{task.id}</span>
                  <LinkParseTaskStatusBadge status={task.status} />
                  <a href={task.url} target="_blank" rel="noreferrer" className="truncate text-sky-700 hover:text-sky-900">
                    {task.url}
                  </a>
                  {task.error ? (
                    <p className="line-clamp-2 text-xs leading-5 text-rose-700">{task.error}</p>
                  ) : task.result.competitor_id ? (
                    <p className="text-xs text-slate-600">已生成竞品 #{String(task.result.competitor_id)}</p>
                  ) : (
                    <p className="text-xs text-slate-500">
                      {task.next_run_at ? `等待执行：${task.next_run_at}` : "等待后台调度"}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-md border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
            还没有公开链接解析任务。可以在概览里提交竞品链接。
          </div>
        )}
      </div>
    </section>
  );
}
