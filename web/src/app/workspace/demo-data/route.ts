import { redirect } from "next/navigation";

import { API_BASE_URL } from "@/lib/api";
import { authHeaders } from "@/lib/session";

/** 处理Workspace/demodata请求：读取表单和路径参数，调用后端 API，并按结果响应或重定向。 */
export async function POST() {
  const response = await fetch(`${API_BASE_URL}/api/v1/workspace/demo-data`, {
    method: "POST",
    headers: await authHeaders(),
  });

  if (!response.ok) {
    // 按状态码区分原因：501 是后端尚未接入演示数据，401/403 才是登录或权限问题。
    if (response.status === 501) redirect("/?demo=unavailable");
    if (response.status === 401 || response.status === 403) redirect("/?demo=forbidden");
    redirect("/?demo=failed");
  }

  redirect("/?demo=created");
}
