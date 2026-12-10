import { backendFetch, describeFailure, redirectWithNotice } from "@/lib/bff";

type RouteContext = {
  params: Promise<{ id: string }>;
};

/** 生成复盘报告：同步调用模型，完成后带着结果提示回到复盘页签。 */
export async function POST(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const back = `/products/${id}?tab=review`;
  const response = await backendFetch(`/api/v1/products/${id}/review-reports/generate`, { method: "POST" });
  if (!response?.ok) {
    redirectWithNotice(back, "error", await describeFailure(response, "生成复盘报告"));
  }
  redirectWithNotice(back, "success", "复盘报告已生成。");
}
