import { getWorkspaces } from "@/lib/api";
import { getActiveWorkspaceId } from "@/lib/session";

/**
 * 解析当前 Workspace，规则与 Agent 中心 selectWorkspace 一致：
 * Cookie 里的 Workspace 仍可访问就用它，否则用第一个可访问的 Workspace。
 * 单工作区账号从没进过 Agent 中心、没写 Cookie 时也能拿到 ID。接口失败或无 Workspace 时返回 null。
 */
export async function resolveWorkspaceId(): Promise<number | null> {
  const activeId = await getActiveWorkspaceId();
  let workspaces: Awaited<ReturnType<typeof getWorkspaces>>;
  try {
    workspaces = await getWorkspaces();
  } catch {
    return activeId;
  }
  const workspace = workspaces.find((item) => item.workspace.id === activeId) ?? workspaces[0] ?? null;
  return workspace ? workspace.workspace.id : null;
}
