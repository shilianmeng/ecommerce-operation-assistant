import { backendFetch, describeFailure, redirectWithNotice } from "@/lib/bff";

type RouteContext = {
  params: Promise<{ id: string }>;
};

/** 生成主图方案：同步调用模型，完成后带着结果提示回到主图页签。 */
export async function POST(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const back = `/products/${id}?tab=main-images`;
  const response = await backendFetch(`/api/v1/products/${id}/creative-plans/main-images/generate`, { method: "POST" });
  if (!response?.ok) {
    redirectWithNotice(back, "error", await describeFailure(response, "生成主图方案"));
  }
  redirectWithNotice(back, "success", "主图方案已生成。");
}
