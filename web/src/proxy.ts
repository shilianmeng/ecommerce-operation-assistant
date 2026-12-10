import { NextRequest, NextResponse } from "next/server";

/** 页面和表单统一验证会话；后端仍逐请求负责权限校验。 */
export async function proxy(request: NextRequest) {
  const token = request.cookies.get("eo_auth_token")?.value;
  let reason = "expired";
  if (token) {
    const base = process.env.API_INTERNAL_BASE_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000";
    let response: Response;
    try {
      response = await fetch(`${base}/api/v1/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }, cache: "no-store",
      });
    } catch {
      // 服务故障交给现有页面错误提示，保留会话，避免把故障误报成过期。
      return NextResponse.next();
    }
    if (response.ok || response.status >= 500) return NextResponse.next();
    const body = await response.json().catch(() => ({}));
    if (response.status === 403 && body.detail === "User is disabled") reason = "disabled";
    else if (response.status !== 401) return NextResponse.next();
  }
  const url = new URL("/login", request.url);
  if (token) url.searchParams.set(reason, "1");
  if (request.method === "GET") url.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
  const result = NextResponse.redirect(url, 303);
  result.cookies.delete("eo_auth_token");
  result.cookies.delete("eo_workspace_id");
  return result;
}

export const config = {
  matcher: ["/", "/products/:path*", "/stores/:path*", "/agent/:path*", "/agent-runs/:path*", "/settings/:path*", "/imports/:path*", "/workspace/:path*"],
};
