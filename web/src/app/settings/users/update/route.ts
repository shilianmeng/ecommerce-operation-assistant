import { revalidatePath } from "next/cache";

import { API_BASE_URL } from "@/lib/api";
import { authHeaders } from "@/lib/session";

/** 修改用户的角色或启用状态。表单只会带其中一项，没带的字段后端保持原值。 */
export async function POST(request: Request) {
  const formData = await request.formData();
  const userId = Number(formData.get("user_id"));
  const role = formData.get("role")?.toString();
  const status = formData.get("status")?.toString();

  let result = "update_failed";
  if (Number.isInteger(userId) && userId > 0 && (role || status)) {
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...(await authHeaders()) },
        body: JSON.stringify(role ? { role } : { status }),
      });
      if (response.ok) result = role ? "role_updated" : status === "disabled" ? "disabled" : "enabled";
    } catch {
      // 后端连不上时同样回到列表页提示失败。
    }
  }

  revalidatePath("/settings/users");
  return new Response(null, { status: 303, headers: { Location: `/settings/users?user=${result}` } });
}
