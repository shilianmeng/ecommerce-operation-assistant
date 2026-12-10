import { revalidatePath } from "next/cache";

import { backendFetch, describeFailure, redirectWithNotice } from "@/lib/bff";

type RouteContext = {
  params: Promise<{ id: string }>;
};

/** 生成投放建议，完成后带着结果提示回到投放页签。 */
export async function POST(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const back = `/products/${id}?tab=ads`;
  const response = await backendFetch(`/api/v1/products/${id}/ad-recommendations/generate`, { method: "POST" });
  revalidatePath(`/products/${id}`);
  if (!response?.ok) {
    redirectWithNotice(back, "error", await describeFailure(response, "生成投放建议"));
  }
  redirectWithNotice(back, "success", "投放建议已生成。");
}
