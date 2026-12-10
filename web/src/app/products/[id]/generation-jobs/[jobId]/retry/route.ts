import { revalidatePath } from "next/cache";

import { backendFetch, describeFailure, formText, redirectWithNotice } from "@/lib/bff";

const allowedTabs = new Set(["overview", "agent", "diagnosis", "main-images", "video", "assets", "links", "ads", "jobs", "review"]);

type RouteContext = {
  params: Promise<{ id: string; jobId: string }>;
};

/** 重试生成任务，完成后回到发起操作的页签并给出结果提示。 */
export async function POST(request: Request, context: RouteContext) {
  const { id, jobId } = await context.params;
  const formData = await request.formData();
  const tab = formText(formData, "tab");
  const back = `/products/${id}?tab=${allowedTabs.has(tab) ? tab : "main-images"}`;
  const response = await backendFetch(`/api/v1/products/${id}/generation-jobs/${jobId}/retry`, { method: "POST" });
  revalidatePath(`/products/${id}`);
  if (!response?.ok) {
    redirectWithNotice(back, "error", await describeFailure(response, "重试生成任务"));
  }
  redirectWithNotice(back, "success", "已重新提交生成任务。");
}
