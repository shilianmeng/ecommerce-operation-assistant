import { z } from "zod";

import { backendFetch, describeFailure, redirectWithNotice } from "@/lib/bff";

const statusSchema = z.object({
  status: z.enum(["draft", "selected", "archived"]),
  tab: z.enum(["main-images", "video"]),
});

const statusLabels = { draft: "草稿", selected: "已选用", archived: "已归档" } as const;

type RouteContext = {
  params: Promise<{ id: string; planId: string }>;
};

/** 修改创意方案状态（草稿 / 选用 / 归档），完成后回到原页签并给出结果提示。 */
export async function POST(request: Request, context: RouteContext) {
  const { id, planId } = await context.params;
  const formData = await request.formData();
  const parsed = statusSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    redirectWithNotice(`/products/${id}?tab=main-images`, "error", "修改方案状态失败：提交的状态不正确。");
  }
  const values = parsed.data;
  const back = `/products/${id}?tab=${values.tab}`;

  const response = await backendFetch(`/api/v1/products/${id}/creative-plans/${planId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: values.status }),
  });

  if (!response?.ok) {
    redirectWithNotice(back, "error", await describeFailure(response, "修改方案状态"));
  }
  redirectWithNotice(back, "success", `方案已改为“${statusLabels[values.status]}”。`);
}
