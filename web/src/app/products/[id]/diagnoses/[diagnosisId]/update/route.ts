import { backendFetch, describeFailure, formLines, formText, redirectWithNotice } from "@/lib/bff";
import type { ProductDetail } from "@/types";

type RouteContext = {
  params: Promise<{ id: string; diagnosisId: string }>;
};

/** 保存人工修改后的诊断，完成后回到诊断页签并给出结果提示。 */
export async function POST(request: Request, context: RouteContext) {
  const { id, diagnosisId } = await context.params;
  const back = `/products/${id}?tab=diagnosis`;
  const formData = await request.formData();
  const productResponse = await backendFetch(`/api/v1/products/${id}`);

  if (!productResponse?.ok) {
    redirectWithNotice(back, "error", await describeFailure(productResponse, "保存诊断"));
  }

  const product = (await productResponse.json()) as ProductDetail;
  const diagnosis = product.diagnoses.find((item) => String(item.id) === diagnosisId);
  if (!diagnosis) {
    redirectWithNotice(back, "error", "保存诊断失败：这条诊断已经不存在，请刷新页面后再试。");
  }

  const response = await backendFetch(`/api/v1/products/${id}/diagnoses/${diagnosisId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      positioning: formText(formData, "positioning"),
      price_band: formText(formData, "price_band"),
      audience_insights: formLines(formData, "audience_insights"),
      pain_points: formLines(formData, "pain_points"),
      selling_point_analysis: formLines(formData, "selling_point_analysis"),
      risks: formLines(formData, "risks"),
      recommendations: formLines(formData, "recommendations"),
      raw_output: {
        ...diagnosis.raw_output,
        edited_by_user: true,
      },
    }),
  });

  if (!response?.ok) {
    redirectWithNotice(back, "error", await describeFailure(response, "保存诊断"));
  }
  redirectWithNotice(back, "success", "诊断已保存。");
}
