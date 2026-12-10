import { backendFetch, describeFailure, formLines, formText, redirectWithNotice } from "@/lib/bff";

type RouteContext = {
  params: Promise<{ id: string; reportId: string }>;
};

/** 保存人工修改后的复盘报告，完成后回到复盘页签并给出结果提示。 */
export async function POST(request: Request, context: RouteContext) {
  const { id, reportId } = await context.params;
  const back = `/products/${id}?tab=review`;
  const formData = await request.formData();
  const response = await backendFetch(`/api/v1/products/${id}/review-reports/${reportId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      period_start: formText(formData, "period_start"),
      period_end: formText(formData, "period_end"),
      summary: formText(formData, "summary"),
      insights: formLines(formData, "insights"),
      next_actions: formLines(formData, "next_actions"),
    }),
  });

  if (!response?.ok) {
    redirectWithNotice(back, "error", await describeFailure(response, "保存复盘报告"));
  }
  redirectWithNotice(back, "success", "复盘报告已保存。");
}
