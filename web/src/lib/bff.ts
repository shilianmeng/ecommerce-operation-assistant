import { redirect } from "next/navigation";
import { NextResponse } from "next/server";

import { agentUrl, type AgentTarget } from "@/lib/agent-url";
import { API_BASE_URL } from "@/lib/api";
import { authHeaders } from "@/lib/session";

export type ResultTone = "success" | "error";

/** 调后端：自动带登录态和工作区请求头；后端连不上时返回 null，而不是让整个路由报错。 */
export async function backendFetch(path: string, init: RequestInit = {}): Promise<Response | null> {
  try {
    return await fetch(`${API_BASE_URL}${path}`, {
      cache: "no-store",
      ...init,
      headers: { ...(await authHeaders()), ...((init.headers as Record<string, string> | undefined) ?? {}) },
    });
  } catch {
    return null;
  }
}

/** 把一次失败的后端调用写成给运营看的一句话：“生成诊断失败：原因”。 */
export async function describeFailure(response: Response | null, action: string): Promise<string> {
  if (!response) return `${action}失败：连不上后端服务，请确认 API 已启动后重试。`;
  if (response.status === 401) return `${action}失败：登录已过期，请重新登录。`;
  if (response.status === 403) return `${action}失败：当前账号没有这个操作的权限。`;
  const detail = await readDetail(response);
  return detail ? `${action}失败：${detail}` : `${action}失败（HTTP ${response.status}），请稍后重试。`;
}

/** 带着结果提示跳回页面：页面读取 notice / notice_tone 两个参数显示提示条。 */
export function redirectWithNotice(path: string, tone: ResultTone, message: string): never {
  const [base, query = ""] = path.split("?");
  const params = new URLSearchParams(query);
  params.set("notice", message.slice(0, 300));
  params.set("notice_tone", tone);
  redirect(`${base}?${params.toString()}`);
}

/** 读取后端报错：FastAPI 的 detail 可能是一句话，也可能是字段校验错误列表。 */
async function readDetail(response: Response): Promise<string> {
  try {
    const data = (await response.clone().json()) as { detail?: unknown; message?: unknown };
    const detail = data.detail ?? data.message;
    if (typeof detail === "string") return detail.trim().slice(0, 200);
    if (Array.isArray(detail) && detail.length > 0) {
      const first = detail[0] as { loc?: unknown[]; msg?: string };
      const field = Array.isArray(first.loc) ? first.loc.filter((part) => part !== "body").join(".") : "";
      return `${field ? `${field}：` : ""}${first.msg ?? "格式不正确"}`.slice(0, 200);
    }
  } catch {
    // 非 JSON 响应（代理错误页等）只给状态码。
  }
  return "";
}

/** 取表单里的一段文本，去掉首尾空白。 */
export function formText(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

/** 取“每行一条”的多行文本，拆成数组并去掉空行。 */
export function formLines(formData: FormData, key: string): string[] {
  return formText(formData, key)
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

/** Agent 中心的结果跳转：target 是要回到的标签和选中项，result 决定提示类型，失败时 message 带上具体原因。 */
export function agentResultRedirect(
  request: Request,
  workspaceId: number | null,
  result: string,
  target: Omit<AgentTarget, "workspaceId">,
  message?: string,
): NextResponse {
  void request;
  return seeOther(agentUrl({ ...target, workspaceId }, { result, message: message?.slice(0, 300) }));
}

/**
 * 303 跳转到站内相对路径。不用 new URL(path, request.url)：next dev 里 request.url 的主机会被规范成 localhost，
 * 用户从 127.0.0.1 打开时会被带到另一个域名，两边 cookie 不通，看起来像掉登录。相对 Location 由浏览器按当前域名解析。
 */
export function seeOther(path: string): NextResponse {
  return new NextResponse(null, { status: 303, headers: { Location: path } });
}

/** 登录页地址：带上 expired 提示和登录后要回到的页面。 */
export function loginPath(next: string): string {
  return `/login?expired=1&next=${encodeURIComponent(next)}`;
}

/** 只接受站内相对路径作为登录后的回跳地址，防止被拼成跳到外站的链接。 */
export function safeNextPath(value: unknown): string {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\")
    ? value
    : "/";
}

/** 带工作区请求头调 Agent 相关接口。 */
export async function workspaceBackendFetch(
  workspaceId: number,
  path: string,
  init: RequestInit = {},
): Promise<Response | null> {
  return backendFetch(path, {
    ...init,
    headers: { ...((init.headers as Record<string, string> | undefined) ?? {}), "X-Workspace-ID": String(workspaceId) },
  });
}

/** 空字符串转成 null，非空去掉首尾空白。 */
export function emptyToNull(value?: string): string | null {
  return value && value.trim() ? value.trim() : null;
}

/** 转成非负整数，不合法或负数按 0 处理。 */
export function toNonNegativeInt(value?: string): number {
  const number = Number(value ?? 0);
  return Number.isFinite(number) && number > 0 ? Math.floor(number) : 0;
}
