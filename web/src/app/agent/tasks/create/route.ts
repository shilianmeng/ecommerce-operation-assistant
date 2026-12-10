import { agentResultRedirect, describeFailure, workspaceBackendFetch } from "@/lib/bff";


/** 处理Agent/任务/创建请求：读取表单和路径参数，调用后端 API，并按结果响应或重定向。 */
export async function POST(request: Request) {
  const formData = await request.formData();
  const workspaceId = positiveInteger(formData.get("workspace_id"));
  if (workspaceId === null) {
    return agentResultRedirect(request, null, "failed", { tab: "new" }, "创建任务失败：没有选中工作区，请刷新页面后重试。");
  }
  const productId = positiveInteger(formData.get("product_id"));
  const storeId = positiveInteger(formData.get("store_id"));
  const workflowKey = textValue(formData.get("workflow_key"));
  const intent = textValue(formData.get("intent"));
  const contextScope: Record<string, number> = {};
  if (productId !== null) contextScope.product_id = productId;
  if (storeId !== null) contextScope.store_id = storeId;

  const response = await workspaceBackendFetch(workspaceId, `/api/v1/workspaces/${workspaceId}/agent/tasks`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      workflow_key: workflowKey,
      intent,
      context_scope: contextScope,
      input_payload: {},
    }),
  });
  if (!response?.ok) {
    return agentResultRedirect(request, workspaceId, "failed", { tab: "new" }, explainMissingContext(await describeFailure(response, "创建任务")));
  }
  // 创建成功后直接打开这个任务；读不到编号就只回任务列表。
  const created = (await response.json().catch(() => null)) as { id?: unknown } | null;
  return agentResultRedirect(request, workspaceId, "created", { tab: "tasks", taskId: typeof created?.id === "number" ? created.id : null });
}




/** 后端缺商品或店铺时只给英文字段名，换成运营看得懂的说法。 */
function explainMissingContext(message: string): string {
  return message
    .replace(/Workflow requires context field: store_id/, "这个目标需要指定店铺，请选好店铺再提交")
    .replace(/Workflow requires context field: product_id/, "这个目标需要指定商品，请选好商品再提交");
}

/** 正整数，封装当前页面重复使用的转换或展示规则，并统一处理空值边界。 */
function positiveInteger(value: FormDataEntryValue | null): number | null {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}


/** 文本值，把不可信表单或 JSON 值转换为页面逻辑可安全使用的类型。 */
function textValue(value: FormDataEntryValue | null): string | null {
  const text = typeof value === "string" ? value.trim() : "";
  return text || null;
}
