import json
from collections.abc import Callable
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
from typing import Any, Generic, Protocol, TypeVar

from pydantic import BaseModel, ConfigDict, Field, ValidationError, field_validator

from app.agents.contracts import (
    CreativePlanDraft,
    DiagnosisDraft,
    ModelUsage,
    ProductContext,
    QualityIssue,
    QualityReport,
)
from app.agents.harness import normalize_model_usage
from app.services.diagnosis import (
    DIAGNOSIS_LIST_FIELDS,
    DIAGNOSIS_TEXT_FIELDS,
    ProductDiagnosisOutput,
)
from app.services.llm import (
    LLMNotConfiguredError,
    LLMResponseError,
    create_json_chat_completion,
)
from app.services.llm_coercion import describe_format_fixes, ensure_text_list, join_text

ValidatedT = TypeVar("ValidatedT")

# 提示词里给出完整示例并标明类型：只列字段名时，模型会把“一句话”字段也写成数组。
DIAGNOSIS_SCHEMA_EXAMPLE = """{
  "positioning": "一句话定位建议（字符串）",
  "price_band": "一句话价格带判断（字符串）",
  "audience_insights": ["人群洞察1", "人群洞察2"],
  "pain_points": ["痛点1", "痛点2"],
  "selling_point_analysis": ["卖点分析1", "卖点分析2"],
  "risks": ["风险1", "风险2"],
  "recommendations": ["可执行的下一步动作1", "可执行的下一步动作2"]
}"""

CREATIVE_TEXT_FIELDS = (
    "title",
    "angle",
    "layout",
    "headline",
    "sub_headline",
    "visual_focus",
    "suitable_audience",
    "image_prompt",
)
CREATIVE_LIST_FIELDS = ("proof_points",)

CREATIVE_SCHEMA_EXAMPLE = """{
  "plans": [
    {
      "title": "方向名称（字符串）",
      "angle": "测试角度（字符串，各方向之间不能重复）",
      "layout": "版式说明（字符串）",
      "headline": "主标题（字符串）",
      "sub_headline": "副标题（字符串）",
      "visual_focus": "视觉重点（字符串）",
      "proof_points": ["证明点1", "证明点2"],
      "suitable_audience": "适合人群（字符串）",
      "image_prompt": "生图提示词（字符串）"
    }
  ]
}"""

# 修复调用只发“原始输出 + 校验错误 + 目标结构”，不重发商品上下文；这里预估它的额外输入量。
REPAIR_PROMPT_TOKENS = 600
MIN_REPAIR_OUTPUT_TOKENS = 600


class ModelCallResult(BaseModel):
    model_config = ConfigDict(extra="forbid")

    output: dict[str, Any]
    model: str | None = None
    usage: ModelUsage = Field(default_factory=ModelUsage)


class CompletionClient(Protocol):
    def __call__(
        self,
        *,
        agent_name: str,
        messages: list[dict[str, str]],
        max_tokens: int,
        temperature: float,
    ) -> ModelCallResult:
        """执行 CompletionClient 封装的调用协议，并返回本次处理结果。"""
        ...


def default_completion_client(
    *,
    agent_name: str,
    messages: list[dict[str, str]],
    max_tokens: int,
    temperature: float,
) -> ModelCallResult:
    """默认模型补全client，把领域输入转换为结构化候选结果，并保留规则兜底和模型用量。"""
    # 节点只通过结构化状态和受控工具交换数据，禁止绕过策略边界写入结果。
    parsed, raw_response = create_json_chat_completion(
        messages,
        max_tokens=max_tokens,
        temperature=temperature,
    )
    return ModelCallResult(
        output=parsed,
        model=raw_response.get("model"),
        usage=normalize_model_usage(raw_response.get("usage")),
    )


@dataclass(frozen=True)
class SpecialistResult:
    output: dict[str, Any] | list[dict[str, Any]]  # agent执行的结果（parsed,response_json）
    usage: ModelUsage


@dataclass(frozen=True)
class _ValidatedCall(Generic[ValidatedT]):
    value: ValidatedT
    model: str | None
    usage: ModelUsage
    raw_output: dict[str, Any]
    repaired: bool


class _OutputRejected(Exception):
    """模型没能给出合格结果；带上已经花掉的用量，兜底时照样记账。"""

    def __init__(self, reason: str, usage: ModelUsage) -> None:
        super().__init__(reason)
        self.reason = reason
        self.usage = usage


def _complete_and_validate(
    completion_client: CompletionClient,
    *,
    agent_name: str,
    messages: list[dict[str, str]],
    max_tokens: int,
    token_budget: int,
    temperature: float,
    validate: Callable[[dict[str, Any]], ValidatedT],
    schema_example: str,
) -> _ValidatedCall[ValidatedT]:
    """调用模型并校验；结构不合格时在预算内让模型按错误修一次，仍不合格才交给规则兜底。"""
    usage = ModelUsage()
    try:
        first = completion_client(
            agent_name=agent_name,
            messages=messages,
            max_tokens=max_tokens,
            temperature=temperature,
        )
    except (LLMNotConfiguredError, LLMResponseError) as exc:
        raise _OutputRejected(str(exc), usage) from exc
    usage = _add_usage(usage, first.usage)
    try:
        return _ValidatedCall(validate(first.output), first.model, usage, first.output, False)
    except ValidationError as exc:
        errors = _summarize_validation_errors(exc)

    repair_tokens = _repair_token_allowance(token_budget, first.usage, max_tokens)
    if repair_tokens is None:
        raise _OutputRejected(f"模型输出未通过结构校验，剩余预算不够修复：{errors}", usage)
    try:
        repaired = completion_client(
            agent_name=agent_name,
            messages=_repair_messages(first.output, errors, schema_example),
            max_tokens=repair_tokens,
            temperature=0,
        )
    except (LLMNotConfiguredError, LLMResponseError) as exc:
        raise _OutputRejected(f"模型输出未通过结构校验，修复调用失败：{errors}", usage) from exc
    usage = _add_usage(usage, repaired.usage)
    try:
        return _ValidatedCall(
            validate(repaired.output),
            repaired.model or first.model,
            usage,
            repaired.output,
            True,
        )
    except ValidationError as exc:
        raise _OutputRejected(
            f"模型输出修复后仍未通过结构校验：{_summarize_validation_errors(exc)}",
            usage,
        ) from exc


def _repair_token_allowance(token_budget: int, first_usage: ModelUsage, max_tokens: int) -> int | None:
    """估算修复调用还能用多少输出 Token；不够写完一份完整结果就不修，避免截断和超支。"""
    remaining = token_budget - first_usage.total_tokens
    estimated_input = first_usage.output_tokens + REPAIR_PROMPT_TOKENS
    allowance = min(max_tokens, remaining - estimated_input)
    needed = max(MIN_REPAIR_OUTPUT_TOKENS, int(first_usage.output_tokens * 1.2))
    return allowance if allowance >= needed else None


def _repair_messages(output: dict[str, Any], errors: str, schema_example: str) -> list[dict[str, str]]:
    """修复提示：只改结构和类型，保留原文内容。"""
    return [
        {
            "role": "system",
            "content": "你是 JSON 结构修复助手。只输出合法 JSON，不输出 Markdown。",
        },
        {
            "role": "user",
            "content": (
                "下面这段 JSON 没有通过结构校验。请只修正结构和字段类型，让它符合目标结构；"
                "保留原有内容和措辞，不要新增事实。缺少的必填字段，用原文已有的信息概括补齐。\n"
                f"目标结构示例：\n{schema_example}\n"
                f"校验错误：{errors}\n"
                f"原始 JSON：{json.dumps(output, ensure_ascii=False)}"
            ),
        },
    ]


def _summarize_validation_errors(exc: ValidationError, limit: int = 6) -> str:
    """把 Pydantic 报错压成“字段: 原因”的短句，不带原始输入，方便写进提示词和事件。"""
    parts = []
    for error in exc.errors()[:limit]:
        location = ".".join(str(part) for part in error.get("loc", ())) or "(整体)"
        parts.append(f"{location}: {error.get('msg', '')}")
    if exc.error_count() > limit:
        parts.append(f"另有 {exc.error_count() - limit} 处")
    return "；".join(parts)


def _add_usage(current: ModelUsage, addition: ModelUsage) -> ModelUsage:
    """累加两次调用的用量。"""
    return ModelUsage(
        input_tokens=current.input_tokens + addition.input_tokens,
        output_tokens=current.output_tokens + addition.output_tokens,
        total_tokens=current.total_tokens + addition.total_tokens,
        calls=current.calls + addition.calls,
    )


def _llm_provenance(call: _ValidatedCall[Any], format_fixes: list[str]) -> dict[str, Any]:
    """模型来源信息：模型名，以及是否经过修复、做过哪些格式兼容。"""
    provenance: dict[str, Any] = {"model": call.model}
    if call.repaired:
        provenance["repaired"] = True
    if format_fixes:
        provenance["format_fixes"] = format_fixes
    return provenance


class DiagnosisAgent:
    def __init__(self, completion_client: CompletionClient) -> None:
        """初始化 DiagnosisAgent 的依赖与运行状态，避免执行阶段临时拼装共享资源。"""
        self.completion_client = completion_client

    def run(
        self,
        context: ProductContext,
        *,
        max_tokens: int,
        revision_feedback: list[dict[str, Any]] | None = None,
        token_budget: int | None = None,
    ) -> SpecialistResult:
        """执行，把领域输入转换为结构化候选结果，并保留规则兜底和模型用量。"""
        try:
            call = _complete_and_validate(
                self.completion_client,
                agent_name="diagnosis_agent",
                messages=_diagnosis_messages(context, revision_feedback or []),
                max_tokens=max_tokens,
                token_budget=token_budget if token_budget is not None else max_tokens,
                temperature=0.25,
                validate=ProductDiagnosisOutput.model_validate,
                schema_example=DIAGNOSIS_SCHEMA_EXAMPLE,
            )
        except _OutputRejected as exc:
            fallback = _rule_based_diagnosis(context, fallback_reason=exc.reason)
            return SpecialistResult(fallback.model_dump(), exc.usage)
        format_fixes = describe_format_fixes(
            call.raw_output,
            text_fields=DIAGNOSIS_TEXT_FIELDS,
            list_fields=DIAGNOSIS_LIST_FIELDS,
            known_fields=ProductDiagnosisOutput.model_fields,
        )
        diagnosis = DiagnosisDraft(
            source="llm",
            **call.value.model_dump(),
            provenance=_llm_provenance(call, format_fixes),
        )
        return SpecialistResult(diagnosis.model_dump(), call.usage)


class _CreativePlanOutput(BaseModel):
    """单个创意方向的模型输出；多余字段忽略，形状偏差按字段类型兼容。"""

    model_config = ConfigDict(extra="ignore")

    title: str = Field(min_length=1)
    angle: str = Field(min_length=1)
    layout: str = Field(min_length=1)
    headline: str = Field(min_length=1)
    sub_headline: str = Field(min_length=1)
    visual_focus: str = Field(min_length=1)
    proof_points: list[str] = Field(default_factory=list)
    suitable_audience: str = Field(min_length=1)
    image_prompt: str = Field(min_length=1)

    @field_validator(*CREATIVE_TEXT_FIELDS, mode="before")
    @classmethod
    def _join_text_fields(cls, value: Any) -> Any:
        return join_text(value)

    @field_validator(*CREATIVE_LIST_FIELDS, mode="before")
    @classmethod
    def _ensure_list_fields(cls, value: Any) -> Any:
        return ensure_text_list(value)


class _CreativePlansOutput(BaseModel):
    plans: list[_CreativePlanOutput] = Field(min_length=3, max_length=6)


def _creative_format_fixes(raw_output: dict[str, Any]) -> list[str]:
    """逐个方向列出格式兼容处理。"""
    plans = raw_output.get("plans")
    if not isinstance(plans, list):
        return []
    fixes: list[str] = []
    for index, plan in enumerate(plans):
        fixes.extend(
            describe_format_fixes(
                plan,
                text_fields=CREATIVE_TEXT_FIELDS,
                list_fields=CREATIVE_LIST_FIELDS,
                known_fields=_CreativePlanOutput.model_fields,
                prefix=f"plans.{index}.",
            )
        )
    return fixes


class CreativeStrategyAgent:
    def __init__(self, completion_client: CompletionClient) -> None:
        """初始化 CreativeStrategyAgent 的依赖与运行状态，避免执行阶段临时拼装共享资源。"""
        self.completion_client = completion_client

    def run(
        self,
        context: ProductContext,
        diagnosis: DiagnosisDraft,
        *,
        max_tokens: int,
        revision_feedback: list[dict[str, Any]] | None = None,
        token_budget: int | None = None,
    ) -> SpecialistResult:
        """执行，把领域输入转换为结构化候选结果，并保留规则兜底和模型用量。"""
        # 节点只通过结构化状态和受控工具交换数据，禁止绕过策略边界写入结果。
        try:
            call = _complete_and_validate(
                self.completion_client,
                agent_name="creative_strategy_agent",
                messages=_creative_messages(context, diagnosis, revision_feedback or []),
                max_tokens=max_tokens,
                token_budget=token_budget if token_budget is not None else max_tokens,
                temperature=0.35,
                validate=_CreativePlansOutput.model_validate,
                schema_example=CREATIVE_SCHEMA_EXAMPLE,
            )
        except _OutputRejected as exc:
            plans = [
                plan.model_dump()
                for plan in _rule_based_creative_plans(
                    context,
                    diagnosis,
                    fallback_reason=exc.reason,
                )
            ]
            return SpecialistResult(plans, exc.usage)
        provenance = _llm_provenance(call, _creative_format_fixes(call.raw_output))
        plans = [
            CreativePlanDraft(
                **plan.model_dump(),
                source="llm",
                provenance=provenance,
            ).model_dump()
            for plan in call.value.plans
        ]
        return SpecialistResult(plans, call.usage)


class QualityReviewAgent:
    BANNED_CLAIMS = ("全网第一", "百分百", "100%有效", "绝对", "保证治愈", "永久")

    def run(
        self,
        diagnosis: DiagnosisDraft,
        creative_plans: list[CreativePlanDraft],
    ) -> QualityReport:
        """执行，把领域输入转换为结构化候选结果，并保留规则兜底和模型用量。"""
        issues: list[QualityIssue] = []
        if len(diagnosis.recommendations) < 2:
            issues.append(
                QualityIssue(
                    code="diagnosis.actions.insufficient",
                    severity="error",
                    field="diagnosis.recommendations",
                    message="诊断至少需要两条可执行建议。",
                )
            )
        if len(creative_plans) < 3:
            issues.append(
                QualityIssue(
                    code="creative.count.insufficient",
                    severity="error",
                    field="creative_plans",
                    message="至少需要三个可测试的创意方向。",
                )
            )

        angles = [plan.angle.strip().lower() for plan in creative_plans]
        if len(set(angles)) != len(angles):
            issues.append(
                QualityIssue(
                    code="creative.angle.duplicate",
                    severity="error",
                    field="creative_plans.angle",
                    message="创意测试角度存在重复，需要拉开差异。",
                )
            )

        for index, plan in enumerate(creative_plans):
            claim_text = " ".join([plan.headline, plan.sub_headline, plan.visual_focus])
            for banned_claim in self.BANNED_CLAIMS:
                if banned_claim.lower() in claim_text.lower():
                    issues.append(
                        QualityIssue(
                            code="creative.claim.prohibited",
                            severity="error",
                            field=f"creative_plans.{index}",
                            message=f"包含不可证明或绝对化表达：{banned_claim}",
                        )
                    )
            if len(plan.proof_points) < 1:
                issues.append(
                    QualityIssue(
                        code="creative.proof.missing",
                        severity="warning",
                        field=f"creative_plans.{index}.proof_points",
                        message="创意方向缺少证明点，人工审核时应补充。",
                    )
                )

        error_count = sum(issue.severity == "error" for issue in issues)
        warning_count = sum(issue.severity == "warning" for issue in issues)
        score = max(0, 100 - error_count * 20 - warning_count * 5)
        return QualityReport(
            passed=error_count == 0,
            score=score,
            issues=issues,
            revision_recommended=error_count > 0,
            checked_rules=[
                "diagnosis_actionability",
                "creative_count",
                "creative_angle_diversity",
                "prohibited_claims",
                "proof_points",
            ],
        )


def _diagnosis_messages(
    context: ProductContext,
    revision_feedback: list[dict[str, Any]],
) -> list[dict[str, str]]:
    """商品诊断消息，把领域输入转换为结构化候选结果，并保留规则兜底和模型用量。"""
    # 节点只通过结构化状态和受控工具交换数据，禁止绕过策略边界写入结果。
    return [
        {
            "role": "system",
            "content": (
                "你是商品运营 Agent 内部的诊断专家。只输出合法 JSON，不输出 Markdown；"
                "不得臆造销量、评价、库存或平台后台数据。"
            ),
        },
        {
            "role": "user",
            "content": (
                "根据商品上下文生成结构化诊断。只输出一个 JSON 对象，结构严格按下面的示例：\n"
                f"{DIAGNOSIS_SCHEMA_EXAMPLE}\n"
                "要求：\n"
                "- positioning 和 price_band 各写一句话，类型是字符串，不要写成数组。\n"
                "- 其余 5 个字段是字符串数组，每个 2-5 条；recommendations 必须可执行。\n"
                "- 信息不足时，在 risks 里写明还需要补充哪些数据。\n"
                f"商品上下文：{context.model_dump_json()}\n"
                f"上一轮质量反馈：{json.dumps(revision_feedback, ensure_ascii=False)}"
            ),
        },
    ]


def _creative_messages(
    context: ProductContext,
    diagnosis: DiagnosisDraft,
    revision_feedback: list[dict[str, Any]],
) -> list[dict[str, str]]:
    """创意消息，把领域输入转换为结构化候选结果，并保留规则兜底和模型用量。"""
    # 节点只通过结构化状态和受控工具交换数据，禁止绕过策略边界写入结果。
    return [
        {
            "role": "system",
            "content": (
                "你是商品运营 Agent 内部的创意策略专家。只输出合法 JSON，不输出 Markdown；"
                "不得使用绝对化、医疗功效或无法证明的承诺。"
            ),
        },
        {
            "role": "user",
            "content": (
                "输出一个 JSON 对象，只有 plans 一个字段，包含 4 个明显不同的主图测试方向。"
                "结构严格按下面的示例：\n"
                f"{CREATIVE_SCHEMA_EXAMPLE}\n"
                "要求：proof_points 是字符串数组（1-3 条），其余字段都是字符串；"
                "4 个方向的 angle 不能重复。\n"
                f"商品上下文：{context.model_dump_json()}\n"
                f"诊断：{diagnosis.model_dump_json()}\n"
                f"上一轮质量反馈：{json.dumps(revision_feedback, ensure_ascii=False)}"
            ),
        },
    ]


def _rule_based_diagnosis(context: ProductContext, *, fallback_reason: str) -> DiagnosisDraft:
    """rulebased商品诊断，把领域输入转换为结构化候选结果，并保留规则兜底和模型用量。"""
    # 节点只通过结构化状态和受控工具交换数据，禁止绕过策略边界写入结果。
    competitor_prices = [_decimal(item.price) for item in context.competitors]
    competitor_prices = [price for price in competitor_prices if price is not None]
    product_price = _decimal(context.price)
    if product_price is None:
        price_band = "商品售价未录入，暂时无法判断价格带。"
    elif not competitor_prices:
        price_band = f"当前商品售价为 {product_price}，还缺少竞品价格样本。"
    else:
        price_band = (
            f"当前售价 {product_price}；竞品样本区间为 "
            f"{min(competitor_prices)}-{max(competitor_prices)}。"
        )

    primary_point = context.selling_points[0] if context.selling_points else "核心使用价值"
    audience = context.target_audience or "目标人群"
    return DiagnosisDraft(
        source="rules",
        positioning=f"围绕“{primary_point}”建立差异化表达，优先面向{audience}。",
        price_band=price_band,
        audience_insights=[
            f"当前目标人群为“{audience}”，素材应对应具体使用场景。",
            "需要继续补充购买动机、决策顾虑和价格敏感度。",
        ],
        pain_points=[
            "用户需要快速理解商品能解决的具体问题。",
            "用户需要价格、效果或使用场景方面的可信证明。",
        ],
        selling_point_analysis=[
            f"优先把“{primary_point}”改写为用户可感知的结果。",
            "其余卖点应作为证明点，而不是堆叠在同一主文案中。",
        ],
        risks=[
            "规则诊断未使用平台后台经营数据，需要人工结合真实表现复核。",
        ],
        recommendations=[
            f"先用“{primary_point}”制作一个场景型主图方向。",
            "再制作对比型和证明型方向，用点击率与转化率验证。",
        ],
        provenance={"fallback_reason": fallback_reason[:500]},
    )


def _rule_based_creative_plans(
    context: ProductContext,
    diagnosis: DiagnosisDraft,
    *,
    fallback_reason: str,
) -> list[CreativePlanDraft]:
    """rulebased创意plans，把领域输入转换为结构化候选结果，并保留规则兜底和模型用量。"""
    # 节点只通过结构化状态和受控工具交换数据，禁止绕过策略边界写入结果。
    focus_points = list(context.selling_points[:3])
    while len(focus_points) < 3:
        focus_points.append(["场景价值", "差异对比", "可信证明"][len(focus_points)])
    audience = context.target_audience or "目标用户"
    price_text = context.price or "当前售价"
    templates = [
        ("场景首屏", "场景需求", f"{focus_points[0]}，使用更轻松", "具体使用场景"),
        ("差异对比", "竞品差异", f"重点看{focus_points[1]}", "左右对比结构"),
        ("痛点结果", "痛点结果", f"想要{focus_points[0]}，先看这一款", "痛点到结果"),
        ("价值组合", "价格理由", f"{price_text} 看懂这组价值", "价格与权益组合"),
    ]
    return [
        CreativePlanDraft(
            title=title,
            angle=angle,
            layout="商品主体居中，主文案置顶，证明标签置于底部，保持移动端可读。",
            headline=headline,
            sub_headline=diagnosis.positioning,
            visual_focus=visual_focus,
            proof_points=focus_points[:2],
            suitable_audience=audience,
            image_prompt=f"电商主图，{context.name}，{visual_focus}，干净背景，清晰商品主体",
            source="rules",
            provenance={"fallback_reason": fallback_reason[:500]},
        )
        for title, angle, headline, visual_focus in templates
    ]


def _decimal(value: str | None) -> Decimal | None:
    """小数，把领域输入转换为结构化候选结果，并保留规则兜底和模型用量。"""
    # 节点只通过结构化状态和受控工具交换数据，禁止绕过策略边界写入结果。
    if value is None:
        return None
    try:
        return Decimal(value)
    except (InvalidOperation, ValueError):
        return None
