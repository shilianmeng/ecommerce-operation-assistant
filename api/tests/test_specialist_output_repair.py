from typing import Any

from app.agents.contracts import DiagnosisDraft, ModelUsage, ProductContext
from app.agents.specialists import CreativeStrategyAgent, DiagnosisAgent, ModelCallResult
from app.services.diagnosis import ProductDiagnosisOutput


class ScriptedClient:
    """按顺序返回预设输出的假模型，记录每次调用的参数。"""

    def __init__(self, outputs: list[dict[str, Any]], usage_per_call: int = 500) -> None:
        self.outputs = list(outputs)
        self.usage_per_call = usage_per_call
        self.calls: list[dict[str, Any]] = []

    def __call__(self, *, agent_name: str, messages: list[dict[str, str]], max_tokens: int, temperature: float) -> ModelCallResult:
        self.calls.append({"agent_name": agent_name, "messages": messages, "max_tokens": max_tokens})
        output = self.outputs.pop(0)
        half = self.usage_per_call // 2
        return ModelCallResult(
            output=output,
            model="fake-model",
            usage=ModelUsage(input_tokens=half, output_tokens=half, total_tokens=self.usage_per_call, calls=1),
        )


def _context() -> ProductContext:
    return ProductContext(product_id=1, name="每日坚果", platform="douyin", price="39.80", selling_points=["独立小包"])


def _valid_diagnosis() -> dict[str, Any]:
    return {
        "positioning": "面向上班族的健康零食",
        "price_band": "39.80 元处于中端价格带",
        "audience_insights": ["上班族", "健身人群"],
        "pain_points": ["零食不健康", "不方便携带"],
        "selling_point_analysis": ["独立小包方便携带", "配比固定"],
        "risks": ["缺少真实评价数据"],
        "recommendations": ["做办公室场景主图", "测试便携卖点"],
    }


def _valid_plans() -> list[dict[str, Any]]:
    return [
        {
            "title": f"方向{index}",
            "angle": f"角度{index}",
            "layout": "主体居中",
            "headline": "每天一包",
            "sub_headline": "独立小包",
            "visual_focus": "办公桌场景",
            "proof_points": ["独立小包"],
            "suitable_audience": "上班族",
            "image_prompt": "坚果，办公桌",
        }
        for index in range(4)
    ]


def _rules_diagnosis() -> DiagnosisDraft:
    return DiagnosisDraft(source="rules", positioning="定位", price_band="价格带")


def test_string_fields_returned_as_lists_are_joined_instead_of_falling_back() -> None:
    raw = _valid_diagnosis()
    raw["positioning"] = ["当前商品定位为办公室健康零食。", "主打便携。"]
    raw["price_band"] = ["售价39.80元，成本较低。", "价格适中，限制冲动消费。"]
    client = ScriptedClient([raw])

    result = DiagnosisAgent(client).run(_context(), max_tokens=2200, token_budget=12000)

    assert result.output["source"] == "llm"
    assert result.output["positioning"] == "当前商品定位为办公室健康零食；主打便携。"
    assert result.output["provenance"]["format_fixes"] == [
        "positioning: 数组已合并为一句",
        "price_band: 数组已合并为一句",
    ]
    assert len(client.calls) == 1
    assert result.usage.calls == 1


def test_invalid_output_is_repaired_once_and_both_calls_are_billed() -> None:
    broken = _valid_diagnosis()
    del broken["positioning"]
    client = ScriptedClient([broken, _valid_diagnosis()])

    result = DiagnosisAgent(client).run(_context(), max_tokens=2200, token_budget=12000)

    assert result.output["source"] == "llm"
    assert result.output["provenance"]["repaired"] is True
    assert len(client.calls) == 2
    assert "positioning" in client.calls[1]["messages"][1]["content"]
    assert result.usage.calls == 2
    assert result.usage.total_tokens == 1000


def test_failed_repair_falls_back_to_rules_but_keeps_usage() -> None:
    broken = _valid_diagnosis()
    del broken["positioning"]
    client = ScriptedClient([broken, broken])

    result = DiagnosisAgent(client).run(_context(), max_tokens=2200, token_budget=12000)

    assert result.output["source"] == "rules"
    assert "修复后仍未通过" in result.output["provenance"]["fallback_reason"]
    assert result.usage.calls == 2
    assert result.usage.total_tokens == 1000


def test_repair_is_skipped_when_budget_is_too_small() -> None:
    broken = _valid_diagnosis()
    del broken["positioning"]
    client = ScriptedClient([broken])

    result = DiagnosisAgent(client).run(_context(), max_tokens=1200, token_budget=1200)

    assert result.output["source"] == "rules"
    assert "预算不够" in result.output["provenance"]["fallback_reason"]
    assert len(client.calls) == 1
    assert result.usage.total_tokens == 500


def test_repair_call_never_exceeds_remaining_budget() -> None:
    broken = _valid_diagnosis()
    del broken["positioning"]
    client = ScriptedClient([broken, _valid_diagnosis()])

    DiagnosisAgent(client).run(_context(), max_tokens=2200, token_budget=2500)

    # 剩余 2500 - 首次 500 - 预估修复输入 (250 + 600) = 1150
    assert client.calls[1]["max_tokens"] == 1150


def test_creative_plans_tolerate_shape_drift_and_extra_fields() -> None:
    plans = _valid_plans()
    plans[0]["proof_points"] = "独立小包"
    plans[1]["headline"] = ["每天一包", "办公室不饿"]
    plans[2]["note"] = "模型多写的字段"
    client = ScriptedClient([{"plans": plans}])

    result = CreativeStrategyAgent(client).run(_context(), _rules_diagnosis(), max_tokens=3000, token_budget=12000)

    assert all(plan["source"] == "llm" for plan in result.output)
    assert result.output[0]["proof_points"] == ["独立小包"]
    assert result.output[1]["headline"] == "每天一包；办公室不饿。"
    assert "note" not in result.output[2]
    fixes = result.output[0]["provenance"]["format_fixes"]
    assert "plans.2.note: 多余字段已忽略" in fixes


def test_prompts_spell_out_field_types() -> None:
    client = ScriptedClient([_valid_diagnosis(), {"plans": _valid_plans()}])

    DiagnosisAgent(client).run(_context(), max_tokens=2200)
    CreativeStrategyAgent(client).run(_context(), _rules_diagnosis(), max_tokens=3000)

    diagnosis_prompt = client.calls[0]["messages"][1]["content"]
    creative_prompt = client.calls[1]["messages"][1]["content"]
    assert '"positioning": "一句话定位建议（字符串）"' in diagnosis_prompt
    assert "不要写成数组" in diagnosis_prompt
    assert '"proof_points": ["证明点1", "证明点2"]' in creative_prompt


def test_service_contract_accepts_the_same_shape_drift() -> None:
    raw = _valid_diagnosis()
    raw["price_band"] = ["中端价格带"]
    raw["risks"] = "缺少评价数据"

    output = ProductDiagnosisOutput.model_validate(raw)

    assert output.price_band == "中端价格带。"
    assert output.risks == ["缺少评价数据"]
