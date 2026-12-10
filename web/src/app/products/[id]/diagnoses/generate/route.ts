import { backendFetch, describeFailure, redirectWithNotice } from "@/lib/bff";

type RouteContext = {
  params: Promise<{ id: string }>;
};

/** 生成商品诊断：同步调用模型，完成后带着结果提示回到诊断页签。 */
export async function POST(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const back = `/products/${id}?tab=diagnosis`;
  const response = await backendFetch(`/api/v1/products/${id}/diagnoses/generate`, { method: "POST" });
  if (!response?.ok) {
    redirectWithNotice(back, "error", await describeFailure(response, "生成诊断"));
  }
  const diagnosis = (await response.json().catch(() => null)) as { source?: string } | null;
  redirectWithNotice(
    back,
    "success",
    diagnosis?.source === "rules"
      ? "诊断已生成。这次模型没有返回可用结果，用的是规则模板，内容比较笼统，建议修改后再用。"
      : "诊断已生成。",
  );
}
