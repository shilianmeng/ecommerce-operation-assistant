import type { UserAccount } from "@/types";

type RoleKey = UserAccount["role"];

export const ROLES: { key: RoleKey; label: string; summary: string }[] = [
  { key: "owner", label: "Owner（所有者）", summary: "全部权限，包括用户管理" },
  { key: "operator", label: "Operator（运营）", summary: "日常运营操作，不能管理用户" },
  { key: "viewer", label: "Viewer（只读）", summary: "只能查看，不能修改" },
];

/** 角色权限对照。只用于展示，实际以后端校验为准（auth.py 的 require_*、agent_tasks.py 的 R3 审批限制），后端规则变了要同步改这里。 */
export const PERMISSION_GROUPS: { title: string; items: { label: string; roles: RoleKey[] }[] }[] = [
  {
    title: "商品与店铺",
    items: [
      { label: "查看商品、店铺和经营数据", roles: ["owner", "operator", "viewer"] },
      { label: "新增、编辑、导入数据", roles: ["owner", "operator"] },
      { label: "确认投放建议", roles: ["owner", "operator"] },
    ],
  },
  {
    title: "Agent 中心",
    items: [
      { label: "查看任务和审批", roles: ["owner", "operator", "viewer"] },
      { label: "发起、取消任务", roles: ["owner", "operator"] },
      { label: "处理一般审批", roles: ["owner", "operator"] },
      { label: "处理高风险审批（R3，如调整真实库存）", roles: ["owner"] },
    ],
  },
  {
    title: "系统设置",
    items: [
      { label: "查看、修改、测试模型配置", roles: ["owner", "operator"] },
      { label: "查看、添加用户，改角色，停用账号", roles: ["owner"] },
    ],
  },
];

/** 角色的中文显示名。 */
export function roleLabel(role: RoleKey): string {
  return ROLES.find((item) => item.key === role)?.label ?? role;
}
