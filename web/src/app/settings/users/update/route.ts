import { revalidatePath } from "next/cache";

import { API_BASE_URL } from "@/lib/api";
import { authHeaders } from "@/lib/session";

/** 每次只修改角色、状态或密码之一，权限由后端再次验证。 */
export async function POST(request: Request) {
  const formData = await request.formData();
  const userId = Number(formData.get("user_id"));
  const role = formData.get("role")?.toString();
  const status = formData.get("status")?.toString();
  const password = formData.get("password")?.toString();

  let result = "update_failed";
  const passwordValid = password !== undefined && password.length >= 8 && password.length <= 128 && password === formData.get("password_confirm");
  if (password !== undefined && !passwordValid) result = "invalid_password";
  if (Number.isInteger(userId) && userId > 0 && [role, status, password].filter((value) => value !== undefined).length === 1 && (password === undefined || passwordValid)) {
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...(await authHeaders()) },
        body: JSON.stringify(password !== undefined ? { password } : role ? { role } : { status }),
      });
      if (response.ok) result = password !== undefined ? "password_updated" : role ? "role_updated" : status === "disabled" ? "disabled" : "enabled";
    } catch {
      // 后端连不上时同样回到列表页提示失败。
    }
  }

  revalidatePath("/settings/users");
  return new Response(null, { status: 303, headers: { Location: `/settings/users?user=${result}` } });
}
