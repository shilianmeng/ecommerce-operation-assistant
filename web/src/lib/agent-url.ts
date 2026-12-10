export const AGENT_TABS = ["approvals", "tasks", "new", "memory", "help"] as const;
export type AgentTab = (typeof AGENT_TABS)[number];

/** 打开 Agent 中心时要落到的位置：哪个标签、选中哪条审批或任务。 */
export type AgentTarget = {
  tab: AgentTab;
  workspaceId?: number | null;
  approvalId?: number | string | null;
  taskId?: number | string | null;
};

/** 标签和选中项都写进地址栏，刷新、返回、把链接发给别人都能回到同一条。 */
export function agentUrl(target: AgentTarget, extra: Record<string, string | undefined> = {}): string {
  const params = new URLSearchParams();
  if (target.workspaceId && Number.isInteger(target.workspaceId) && target.workspaceId > 0) {
    params.set("workspace", String(target.workspaceId));
  }
  params.set("tab", target.tab);
  if (target.approvalId) params.set("approval", String(target.approvalId));
  if (target.taskId) params.set("task", String(target.taskId));
  for (const [key, value] of Object.entries(extra)) {
    if (value) params.set(key, value);
  }
  return `/agent?${params.toString()}`;
}

export function isAgentTab(value: unknown): value is AgentTab {
  return AGENT_TABS.includes(value as AgentTab);
}
