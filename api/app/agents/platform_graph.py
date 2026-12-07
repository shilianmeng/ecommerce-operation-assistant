from dataclasses import dataclass
from gc import garbage
from typing import Any, Callable, TypedDict

from langgraph.graph import END, START, StateGraph
from langgraph.types import interrupt

from app.agents.registry import QUALITY_COMPLIANCE_AGENT, WorkflowDefinition


class PlatformWorkflowState(TypedDict, total=False):
    run_id: int
    task_id: int
    workspace_id: int
    context_scope: dict[str, Any]
    context: dict[str, Any]
    agent_outputs: dict[str, Any]
    quality_report: dict[str, Any]
    approval: dict[str, Any]
    final_output: dict[str, Any]
    final_status: str


@dataclass(frozen=True)
class PlatformWorkflowDependencies:
    load_context: Callable[[int], dict[str, Any]]   # 加载上下文的函数
    run_specialist: Callable[[str, dict[str, Any], dict[str, Any]], dict[str, Any]]  # 专家节点执行函数
    evaluate_quality: Callable[[dict[str, Any], dict[str, Any]], dict[str, Any]]    # 质量合规检测节点函数
    finalize: Callable[[int, dict[str, Any]], dict[str, Any]]      # 收尾节点逻辑实现函数
    record_event: Callable[[int, str, str | None, dict[str, Any]], None]    # 事件记录的函数

def build_platform_workflow_graph(
    *,
    workflow: WorkflowDefinition,
    checkpointer: Any,
    deps: PlatformWorkflowDependencies,
):
    # 加载上下文节点
    def load_context_node(state: PlatformWorkflowState) -> dict[str, Any]:
        # 1.调用deps.load_context加载上下文
        context = deps.load_context(state["task_id"])
        # 2.调用deps.record_event记录事件
        deps.record_event(state["run_id"], "context_loaded", None, {"context": context})
        return {
            "context": context,
            "agent_outputs": {}
        }

    # 专家节点
    def specialist_node(agent_key: str):
        def execute(state: PlatformWorkflowState) -> dict[str, Any]:
            # 1.从state获取上一个节点输出
            outputs = dict(state.get("agent_outputs", {}))
            # 2.执行当前agent
            output = deps.run_specialist(agent_key, state["context"], outputs)
            # 3.将当前agent执行结果设置到 输出对象
            outputs[agent_key] = output
            # 4.事件记录
            deps.record_event(
                state["run_id"],
                "agent_step_completed",
                agent_key,
                {"output": output},
            )
            return {
                "agent_outputs": outputs
            }
        return execute

    # 质量合规检测节点
    def quality_node(state: PlatformWorkflowState) -> dict[str, Any]:
        """执行质量节点"""
        report = deps.evaluate_quality(state["context"], state.get("agent_outputs", {}))
        deps.record_event(
            state["run_id"],
            "quality_review_completed",
            QUALITY_COMPLIANCE_AGENT,
            {"quality_report": report},
        )
        return {
            "quality_report": report
        }

    # 审批节点
    def approval_node(state: PlatformWorkflowState) -> dict[str, Any]:
        """执行审批节点，从共享状态读取必要输入，并只返回当前节点负责的增量字段。"""
        decision = interrupt(
            {
                "action_key": "workflow.accept_result",
                "risk_level": workflow.default_risk_level.value,
                "workflow_key": workflow.key,
                "draft_output": state.get("agent_outputs", {}),
                "quality_report": state.get("quality_report", {}),
            }
        )
        return {
            "approval": decision
        }

    # 质量审核失败
    def quality_failed_node(_state: PlatformWorkflowState) -> dict[str, Any]:
        return {
            "final_status": "quality_failed"
        }

    # 收尾节点
    def finalize_node(state: PlatformWorkflowState) -> dict[str, Any]:
        # 1.获取所有agent执行结果
        outputs = state.get("agent_outputs", {})
        # 2.获取用户点击【编辑并审批】按钮的 输入内容
        edited_output = state.get("approval", {}).get("edited_output")
        if isinstance(edited_output, dict):
            outputs = edited_output
            report = deps.evaluate_quality(state["context"], outputs)
            deps.record_event(
                state["run_id"],
                "edited_output_quality_review_completed",
                QUALITY_COMPLIANCE_AGENT,
                {"quality_report": report},
            )
            if report.get("passed") is not True:
                return {
                    "agent_outputs": outputs,
                    "quality_report": report,
                    "final_status": "quality_failed",
                }
        # 3.执行收尾节点的落库操作
        final_output = deps.finalize(state["run_id"], outputs)
        return {
            "agent_outputs": outputs,
            "final_output": final_output,
            "final_status": "completed",
        }

    # 质量合规检测路由函数
    def route_after_quality(state: PlatformWorkflowState) -> str:
        if state.get("quality_report", {}).get("passed") is True:
            return "passed"
        else:
            return "failed"

    graph = StateGraph(PlatformWorkflowState)
    graph.add_node("load_context", load_context_node)
    graph.add_node("quality_compliance", quality_node)
    graph.add_node("approval_gate", approval_node)
    graph.add_node("finalize", finalize_node)
    graph.add_node("quality_failed", quality_failed_node)

    graph.add_edge(START, "load_context")
    previous_node = "load_context"
    for agent_key in workflow.agents:
        if agent_key == QUALITY_COMPLIANCE_AGENT:
            continue
        graph.add_node(agent_key, specialist_node(agent_key))
        graph.add_edge(previous_node, agent_key)
        previous_node = agent_key
    graph.add_edge(previous_node, "quality_compliance")

    if workflow.default_risk_level.value in {"R2", "R3"}:
        graph.add_conditional_edges(
            "quality_compliance",
            route_after_quality,
            {
                "passed": "approval_gate",
                "failed": "quality_failed"
            },
        )
        graph.add_edge("approval_gate", "finalize")
    else:
        graph.add_conditional_edges(
            "quality_compliance",
            route_after_quality,
            {
                "passed": "finalize",
                "failed": "quality_failed"
            },
        )
    graph.add_edge("finalize", END)
    graph.add_edge("quality_failed", END)
    return graph.compile(checkpointer=checkpointer)


