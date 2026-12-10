import { revalidatePath } from "next/cache";

import { API_BASE_URL } from "@/lib/api";
import { authHeaders } from "@/lib/session";

/** 处理模型设置/users/创建请求：读取表单和路径参数，调用后端 API，并按结果响应或重定向。 */
export async function POST(request: Request) {
  const formData = await request.formData();
  const password = formData.get("password")?.toString() ?? "";
  let result = "failed";
  if (password.length < 8 || password.length > 128) {
    return new Response(null, { status: 303, headers: { Location: "/settings/users?user=invalid_password" } });
  }
  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await authHeaders()) },
      body: JSON.stringify({
        email: formData.get("email")?.toString() ?? "",
        display_name: formData.get("display_name")?.toString() ?? "",
        role: formData.get("role")?.toString() ?? "operator",
        status: "active",
        password,
      }),
    });
    if (response.ok) result = "created";
  } catch {
    // 不在 URL 或错误提示中回显密码。
  }

  revalidatePath("/settings/users");
  // 303 让浏览器改用 GET 打开结果页，刷新时不会重复提交。
  return new Response(null, { status: 303, headers: { Location: `/settings/users?user=${result}` } });
}

