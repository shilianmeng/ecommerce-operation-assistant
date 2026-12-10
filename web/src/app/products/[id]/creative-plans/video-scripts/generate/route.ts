import { backendFetch, describeFailure, redirectWithNotice } from "@/lib/bff";

type RouteContext = {
  params: Promise<{ id: string }>;
};

/** 生成视频脚本：同步调用模型，完成后带着结果提示回到视频页签。 */
export async function POST(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const back = `/products/${id}?tab=video`;
  const response = await backendFetch(`/api/v1/products/${id}/creative-plans/video-scripts/generate`, { method: "POST" });
  if (!response?.ok) {
    redirectWithNotice(back, "error", await describeFailure(response, "生成视频脚本"));
  }
  redirectWithNotice(back, "success", "视频脚本已生成。");
}
