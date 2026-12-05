from dataclasses import dataclass

from app.agents.definitions import AgentPolicyError, require_tool_permission
from app.agents.registry import AGENT_REGISTRY, TOOL_REGISTRY
from app.models import AgentRiskLevel, UserRole


@dataclass(frozen=True)
class PolicyDecision:
    allowed: bool   # allowed为True,表示此agent可以调用这个工具
    requires_approval: bool # requires_approval为True,表示此工具调用需要审批
    risk_level: AgentRiskLevel # risk_level表示此工具的风险等级
    reason: str # 如果拒绝工具，reason表示拒绝原因

# 授权工具调用
def authorize_tool(
    *,
    agent_key: str,
    tool_key: str,
    workspace_role: UserRole,
) -> PolicyDecision:
    # 从注册信息中，根据agent_key获取AgentDefinition对象
    agent = AGENT_REGISTRY.get(agent_key)
    # 从注册信息中，根据tool_key获取ToolDefinition对象
    tool = TOOL_REGISTRY.get(tool_key)
    if agent is None:
        raise AgentPolicyError(f"Agent is not registered: {agent_key}")
    if tool is None:
        raise AgentPolicyError(f"Tool is not registered: {tool_key}")
    # 获取此agent的工具白名单，判断tool是否在白名单中
    if tool_key not in agent.tool_allowlist:
        raise AgentPolicyError(f"Agent {agent_key} is not allowed to use tool {tool_key}")
    # 验证：Viewer只能调用R0工具
    if workspace_role == UserRole.VIEWER and tool.risk_level != AgentRiskLevel.R0:
        return PolicyDecision(False, False, tool.risk_level, "Viewer 只能执行只读分析")
    # 验证：R3工具只能由Owner调用
    if tool.owner_only and workspace_role != UserRole.OWNER:
        return PolicyDecision(False, False, tool.risk_level, "该高风险动作仅 Workspace Owner 可执行")
    # 验证：R2和R3工具需要审批
    requires_approval = tool.risk_level in {AgentRiskLevel.R2, AgentRiskLevel.R3}
    return PolicyDecision(True, requires_approval, tool.risk_level, "策略校验通过")