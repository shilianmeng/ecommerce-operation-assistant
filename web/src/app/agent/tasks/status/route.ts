import { NextResponse } from "next/server";

import { workspaceBackendFetch } from "@/lib/bff";
import { statusSignature } from "@/lib/status-signature";

/** 轮询用：只查任务和审批的状态，返回状态签名，不渲染整页。 */
export async function GET(request: Request) {
  const workspaceId = Number(new URL(request.url).searchParams.get("workspace"));
  if (!Number.isInteger(workspaceId) || workspaceId <= 0) {
    return NextResponse.json({ error: "invalid workspace" }, { status: 400 });
  }
  const [tasksResponse, approvalsResponse] = await Promise.all([
    workspaceBackendFetch(workspaceId, `/api/v1/workspaces/${workspaceId}/agent/tasks`),
    workspaceBackendFetch(workspaceId, `/api/v1/workspaces/${workspaceId}/agent/approvals`),
  ]);
  if (!tasksResponse?.ok || !approvalsResponse?.ok) {
    return NextResponse.json({ error: "unavailable" }, { status: 502 });
  }
  const tasks = (await tasksResponse.json()) as Array<{ id: number; status: string }>;
  const approvals = (await approvalsResponse.json()) as Array<{ id: number; status: string }>;
  return NextResponse.json({ signature: `${statusSignature(tasks)}|${statusSignature(approvals)}` });
}
