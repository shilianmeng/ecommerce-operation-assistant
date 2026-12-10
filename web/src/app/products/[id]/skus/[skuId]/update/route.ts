import { redirect } from "next/navigation";
import { z } from "zod";

import { API_BASE_URL } from "@/lib/api";
import { authHeaders } from "@/lib/session";
import { emptyToNull, toNonNegativeInt } from "@/lib/bff";

const skuUpdateSchema = z.object({
  sku_code: z.string().min(1),
  name: z.string().min(1),
  price: z.string().optional(),
  cost: z.string().optional(),
  status: z.enum(["active", "inactive"]),
  warning_threshold: z.string().optional(),
  location: z.string().optional(),
});

type RouteContext = {
  params: Promise<{ id: string; skuId: string }>;
};

/** 处理商品/skus/更新请求：读取表单和路径参数，调用后端 API，并按结果响应或重定向。 */
export async function POST(request: Request, context: RouteContext) {
  const { id, skuId } = await context.params;
  const formData = await request.formData();
  const values = skuUpdateSchema.parse(Object.fromEntries(formData.entries()));

  const response = await fetch(`${API_BASE_URL}/api/v1/products/${id}/skus/${skuId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...(await authHeaders()) },
    body: JSON.stringify({
      sku_code: values.sku_code,
      name: values.name,
      price: emptyToNull(values.price),
      cost: emptyToNull(values.cost),
      status: values.status,
      warning_threshold: toNonNegativeInt(values.warning_threshold),
      location: emptyToNull(values.location),
    }),
  });

  if (!response.ok) {
    // 编辑失败单独标记，带上 SKU id：商品页据此展开这条 SKU 的编辑区并回填，不去打开「新建 SKU」抽屉。
    redirect(`/products/${id}?tab=overview&sku=update_failed&sku_id=${skuId}`);
  }

  redirect(`/products/${id}?tab=overview&sku=updated`);
}
