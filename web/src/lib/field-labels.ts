/** Agent 产出、任务上下文和记忆里常见字段的中文名；没收录的字段原样显示键名。 */
const FIELD_LABELS: Record<string, string> = {
  diagnosis: "运营诊断",
  creative_plans: "创意方向",
  positioning: "定位",
  price_band: "价格带",
  audience_insights: "人群洞察",
  pain_points: "用户痛点",
  selling_point_analysis: "卖点分析",
  risks: "风险",
  recommendations: "下一步建议",
  title: "名称",
  angle: "测试角度",
  layout: "版式",
  headline: "主标题",
  sub_headline: "副标题",
  visual_focus: "视觉重点",
  proof_points: "证明点",
  suitable_audience: "适合人群",
  image_prompt: "生图提示词",
  summary: "摘要",
  insights: "洞察",
  next_actions: "下一步",
  actions: "建议动作",
  priorities: "优先处理",
  evidence_count: "依据条数",
  recommendation: "建议",
  promotion_link_drafts: "推广链接草稿",
  guardrails: "约束",
  asset_requests: "素材需求",
  requires_human_selection: "需要人工挑选",
  inventory_rows: "库存明细",
  writes_inventory: "会改库存",
  product_id: "商品 ID",
  product_name: "商品",
  store_id: "店铺 ID",
  kind: "类型",
  status: "状态",
  prompt: "提示词",
  intent: "目标",
  workflow_key: "工作流",
  outputs: "产出",
  artifacts: "生成的记录",
  score: "质检分",
  passed: "是否通过",
  issues: "问题",
  message: "说明",
  value: "内容",
  note: "备注",
  ecommerce_operations_agent: "运营协调",
  market_intelligence_agent: "市场情报",
  product_strategy_agent: "商品策略",
  creative_strategy_agent: "创意策略",
  content_production_agent: "内容生产",
  growth_experiment_agent: "增长实验",
  performance_review_agent: "经营复盘",
  inventory_operations_agent: "库存运营",
  quality_compliance_agent: "质量合规",
};

/** 系统内部字段：编辑时原样保留，但不展示给审核人。 */
export const INTERNAL_FIELDS = new Set(["source", "provenance", "edited_by_user", "raw_output"]);

export function fieldLabel(key: string): string {
  return FIELD_LABELS[key] ?? key;
}

/** 风险等级的业务说法。 */
export const RISK_LABELS: Record<string, string> = {
  R0: "只读",
  R1: "生成草稿",
  R2: "会改正式数据",
  R3: "高风险操作",
};

/** 审批动作的业务说法。 */
export const ACTION_LABELS: Record<string, string> = {
  "workflow.accept_result": "采用工作流结果",
};
