import { revalidatePath } from "next/cache";

import { backendFetch, describeFailure, redirectWithNotice } from "@/lib/bff";

type RouteContext = {
  params: Promise<{ id: string; planId: string }>;
};

/** 提交单个主图方案的图片生成任务（后台执行）。 */
export async function POST(_request: Request, context: RouteContext) {
  const { id, planId } = await context.params;
  const back = `/products/${id}?tab=main-images`;
  const response = await backendFetch(`/api/v1/products/${id}/creative-plans/${planId}/images/generate`, { method: "POST" });
  revalidatePath(`/products/${id}`);
  if (!response?.ok) {
    redirectWithNotice(back, "error", await describeFailure(response, "提交图片生成"));
  }
  redirectWithNotice(back, "success", "图片生成任务已提交，完成后页面会自动刷新。");
}
