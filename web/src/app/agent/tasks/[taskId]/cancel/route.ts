import { agentResultRedirect, describeFailure, workspaceBackendFetch } from "@/lib/bff";

type RouteContext = { params: Promise<{ taskId: string }> };

/** 取消 Agent 任务，完成后回到任务中心并提示结果。 */
export async function POST(request: Request, context: RouteContext) {
  const { taskId } = await context.params;
  const formData = await request.formData();
  const workspaceId = Number(formData.get("workspace_id"));
  if (!Number.isInteger(workspaceId) || workspaceId <= 0 || !/^\d+$/.test(taskId)) {
    return agentResultRedirect(request, null, "failed", { tab: "tasks" }, "取消任务失败：提交的内容不完整，请刷新页面后重试。");
  }
  const response = await workspaceBackendFetch(workspaceId, `/api/v1/workspaces/${workspaceId}/agent/tasks/${taskId}/cancel`, {
    method: "POST",
  });
  if (!response?.ok) {
    return agentResultRedirect(request, workspaceId, "failed", { tab: "tasks", taskId }, await describeFailure(response, "取消任务"));
  }
  return agentResultRedirect(request, workspaceId, "cancelled", { tab: "tasks", taskId });
}
