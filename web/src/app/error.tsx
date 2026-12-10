"use client";

import { RefreshCw, ServerCrash } from "lucide-react";

/** 页面加载出错时的提示：后端连不上时说明原因并提供重试，而不是显示成“暂无数据”。 */
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const backendDown = error.name === "BackendUnavailableError" || error.message.includes("后端服务连不上");
  return (
    <main className="flex min-h-[60vh] items-center justify-center p-6">
      <div className="max-w-lg rounded-md border border-rose-200 bg-white p-8 text-center">
        <ServerCrash className="mx-auto h-8 w-8 text-rose-600" aria-hidden="true" />
        <h1 className="mt-4 text-xl font-semibold text-slate-950">
          {backendDown ? "后端服务连不上" : "页面加载出错了"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          {backendDown
            ? "数据接口没有响应，可能是 API 服务没启动或网络断开。启动后点下面的按钮重试。"
            : "这次加载没有成功，可以重试一次；如果一直出现，请把页面地址和操作步骤记下来排查。"}
        </p>
        <button type="button" onClick={reset} className="btn-primary mt-6">
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          重试
        </button>
      </div>
    </main>
  );
}
