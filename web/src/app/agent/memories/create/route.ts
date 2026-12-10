import { agentResultRedirect, describeFailure, workspaceBackendFetch } from "@/lib/bff";


/** 处理Agent/记忆/创建请求：读取表单和路径参数，调用后端 API，并按结果响应或重定向。 */
export async function POST(request: Request) {
  const formData = await request.formData();
  const workspaceId = Number(formData.get("workspace_id"));
  const scopeType = String(formData.get("scope_type") ?? "");
  const scopeId = String(formData.get("scope_id") ?? "").trim() || null;
  const memoryKey = String(formData.get("memory_key") ?? "").trim();
  const memoryValue = String(formData.get("memory_value") ?? "").trim();
  const valid =
    Number.isInteger(workspaceId) &&
    workspaceId > 0 &&
    ["workspace", "store", "product", "user"].includes(scopeType) &&
    memoryKey.length > 0 &&
    memoryValue.length > 0;
  if (!valid) {
    return agentResultRedirect(request, workspaceId, "failed", { tab: "memory" }, "保存记忆失败：请填写记忆的键和内容。");
  }
  const response = await workspaceBackendFetch(workspaceId, `/api/v1/workspaces/${workspaceId}/agent/memories`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      scope_type: scopeType,
      scope_id: scopeId,
      memory_key: memoryKey,
      schema_version: "1.0",
      content: { value: memoryValue },
      source_type: "user_confirmed",
      source_reference: { source: "agent_center" },
    }),
  });
  if (!response?.ok) {
    return agentResultRedirect(request, workspaceId, "failed", { tab: "memory" }, await describeFailure(response, "保存记忆"));
  }
  return agentResultRedirect(request, workspaceId, "memory-created", { tab: "memory" });
}
