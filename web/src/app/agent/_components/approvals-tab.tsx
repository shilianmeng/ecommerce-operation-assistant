import Link from "next/link";

import { ApprovalReviewForm } from "@/components/approval-review-form";
import { agentUrl } from "@/lib/agent-url";
import { ACTION_LABELS } from "@/lib/field-labels";
import type { AgentApproval, AgentTask } from "@/types";

import { EmptyText, ListItem, MasterDetail, RiskBadge, formatDate } from "./shared";

/** 审批收件箱：左边选一条，右边只处理这一条。 */
export function ApprovalsTab({
  approvals,
  tasks,
  workflowTitles,
  workspaceId,
  selectedId,
  canEdit,
}: {
  approvals: AgentApproval[];
  tasks: AgentTask[];
  workflowTitles: Map<string, string>;
  workspaceId: number;
  selectedId?: string;
  canEdit: boolean;
}) {
  // 先来的排前面：新审批到达时默认选中的那条不变，不会把正在改的内容换掉。
  const ordered = [...approvals].sort((a, b) => a.id - b.id);
  if (ordered.length === 0 && !selectedId) return <EmptyText text="当前没有待审批的内容。" />;

  const selected = selectedId ? ordered.find((item) => String(item.id) === selectedId) : ordered[0];
  const taskById = new Map(tasks.map((task) => [task.id, task]));
  const titleOf = (approval: AgentApproval) => {
    const task = taskById.get(approval.task_id);
    return (task && workflowTitles.get(task.workflow_key)) ?? `任务 #${approval.task_id}`;
  };

  return (
    <MasterDetail
      listLabel="待审批列表"
      opened={Boolean(selectedId)}
      backHref={agentUrl({ tab: "approvals", workspaceId })}
      list={
        ordered.length === 0 ? <EmptyText text="当前没有待审批的内容。" /> : (
          <ul className="grid gap-2">
            {ordered.map((approval) => (
              <ListItem key={approval.id} href={agentUrl({ tab: "approvals", workspaceId, approvalId: approval.id })} selected={approval.id === selected?.id}>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium">{titleOf(approval)}</p>
                  <RiskBadge level={approval.risk_level} />
                </div>
                <p className="mt-1 text-xs text-slate-500">{ACTION_LABELS[approval.action_key] ?? approval.action_key}</p>
                <p className="mt-1 text-xs text-slate-500">任务 #{approval.task_id} · {formatDate(approval.created_at)}</p>
              </ListItem>
            ))}
          </ul>
        )
      }
      detail={
        selected ? (
          <section className="rounded-md border border-slate-200 bg-white p-4 lg:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold">{ACTION_LABELS[selected.action_key] ?? selected.action_key} · {titleOf(selected)}</h2>
                <p className="mt-1 text-sm text-slate-500">
                  <Link href={agentUrl({ tab: "tasks", workspaceId, taskId: selected.task_id })} className="text-cyan-700 hover:underline">任务 #{selected.task_id}</Link>
                  {" · "}提交于 {formatDate(selected.created_at)}
                  {selected.expires_at ? ` · ${formatDate(selected.expires_at)} 过期` : ""}
                </p>
              </div>
              <RiskBadge level={selected.risk_level} />
            </div>
            <QualitySummary report={selected.request_payload.quality_report} />
            <div className="mt-4">
              {/* key 必须带审批编号：换一条时整张表单重建，不会把上一条的修改带过来。 */}
              <ApprovalReviewForm key={selected.id} approvalId={selected.id} taskId={selected.task_id} workspaceId={workspaceId} draftOutput={selected.request_payload.draft_output} canEdit={canEdit} />
            </div>
          </section>
        ) : (
          <EmptyText text="这条审批已经处理过、过期或不存在，请从待审批列表里重新选一条。" />
        )
      }
    />
  );
}

/** 审批前的质检结果摘要：分数和问题，没有就不显示。 */
function QualitySummary({ report }: { report: unknown }) {
  if (!report || typeof report !== "object") return null;
  const { score, passed, issues } = report as { score?: unknown; passed?: unknown; issues?: unknown };
  if (typeof score !== "number") return null;
  const messages = Array.isArray(issues)
    ? issues.map((issue) => (issue && typeof issue === "object" ? String((issue as { message?: unknown }).message ?? "") : "")).filter(Boolean)
    : [];
  return (
    <div className={`mt-3 rounded-md px-3 py-2 text-sm ${passed === true ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"}`}>
      质检 {score} 分{passed === true ? "，已通过" : "，未通过"}
      {messages.length ? <ul className="mt-1 list-disc pl-5 text-xs">{messages.map((text) => <li key={text}>{text}</li>)}</ul> : null}
    </div>
  );
}
