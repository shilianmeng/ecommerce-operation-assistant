import { backendFetch, describeFailure, formLines, formText, redirectWithNotice } from "@/lib/bff";
import type { ProductDetail } from "@/types";

type RouteContext = {
  params: Promise<{ id: string; planId: string }>;
};

/** 保存人工修改后的主图方案，完成后回到主图页签并给出结果提示。 */
export async function POST(request: Request, context: RouteContext) {
  const { id, planId } = await context.params;
  const back = `/products/${id}?tab=main-images`;
  const formData = await request.formData();
  // 读取原方案要带登录态：之前漏了认证头，后端返回 401，导致每次保存都失败。
  const productResponse = await backendFetch(`/api/v1/products/${id}`);

  if (!productResponse?.ok) {
    redirectWithNotice(back, "error", await describeFailure(productResponse, "保存主图方案"));
  }

  const product = (await productResponse.json()) as ProductDetail;
  const plan = product.creative_plans.find((item) => String(item.id) === planId);
  if (!plan) {
    redirectWithNotice(back, "error", "保存主图方案失败：这个方案已经不存在，请刷新页面后再试。");
  }

  const title = formText(formData, "title") || plan.title;
  const angle = formText(formData, "angle");
  const content = {
    ...plan.content,
    angle,
    headline: formText(formData, "headline"),
    sub_headline: formText(formData, "sub_headline"),
    layout: formText(formData, "layout"),
    visual_focus: formText(formData, "visual_focus"),
    proof_points: formLines(formData, "proof_points"),
    image_prompt: formText(formData, "image_prompt"),
    edited_by_user: true,
  };

  const response = await backendFetch(`/api/v1/products/${id}/creative-plans/${planId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title,
      rationale: angle || plan.rationale,
      content,
    }),
  });

  if (!response?.ok) {
    redirectWithNotice(back, "error", await describeFailure(response, "保存主图方案"));
  }
  redirectWithNotice(back, "success", `主图方案“${title}”已保存。`);
}
