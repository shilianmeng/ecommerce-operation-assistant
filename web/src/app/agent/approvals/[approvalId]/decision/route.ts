import { agentResultRedirect, describeFailure, workspaceBackendFetch } from "@/lib/bff";

type RouteContext = { params: Promise<{ approvalId: string }> };

/** 审批决定：批准（可带修改后的产出）或拒绝，完成后回到审批收件箱并提示结果。 */
export async function POST(request: Request, context: RouteContext) {
  const { approvalId } = await context.params;
  const formData = await request.formData();
  const workspaceId = Number(formData.get("workspace_id"));
  const taskId = String(formData.get("task_id") ?? "");
  const decision = formData.get("decision");
  const editedOutputText = String(formData.get("edited_output") ?? "").trim();
  const valid =
    Number.isInteger(workspaceId) &&
    workspaceId > 0 &&
    /^\d+$/.test(approvalId) &&
    (decision === "approve" || decision === "reject");
  if (!valid) {
    return agentResultRedirect(request, workspaceId, "failed", { tab: "approvals", approvalId }, "审批失败：提交的内容不完整，请刷新页面后重试。");
  }

  let decisionPayload: Record<string, unknown> = {};
  if (decision === "approve" && editedOutputText) {
    try {
      const editedOutput: unknown = JSON.parse(editedOutputText);
      if (!editedOutput || typeof editedOutput !== "object" || Array.isArray(editedOutput)) {
        throw new Error("edited_output must be an object");
      }
      decisionPayload = { edited_output: editedOutput };
    } catch {
      return agentResultRedirect(request, workspaceId, "failed", { tab: "approvals", approvalId }, "审批失败：修改后的内容格式不正确，请刷新页面后重新编辑。");
    }
  }

  const response = await workspaceBackendFetch(workspaceId, `/api/v1/workspaces/${workspaceId}/agent/approvals/${approvalId}/decision`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ decision, decision_payload: decisionPayload }),
  });
  if (!response?.ok) {
    return agentResultRedirect(request, workspaceId, "failed", { tab: "approvals", approvalId }, await describeFailure(response, decision === "approve" ? "批准" : "拒绝"));
  }
  return agentResultRedirect(request, workspaceId, decision === "approve" ? "approved" : "rejected", { tab: "approvals", taskId: /^\d+$/.test(taskId) ? taskId : null });
}
