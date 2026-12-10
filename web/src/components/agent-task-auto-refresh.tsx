import { StatusWatcher } from "@/components/status-watcher";

/** 有任务在排队或执行时，每 3 秒只查一次任务和审批状态，变了才刷新 Agent 中心。 */
export function AgentTaskAutoRefresh({
  workspaceId,
  active,
  initialSignature,
}: {
  workspaceId: number;
  active: boolean;
  initialSignature: string;
}) {
  return (
    <StatusWatcher
      url={`/agent/tasks/status?workspace=${workspaceId}`}
      initialSignature={initialSignature}
      active={active}
      intervalMs={3000}
    />
  );
}
