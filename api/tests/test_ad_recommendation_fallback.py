from copy import deepcopy
from datetime import datetime, UTC

import pytest

from app.models import Platform, Product
from app.schemas import AdRecommendationRead
from app.services import ad_recommendations as service
from app.services.llm import LLMNotConfiguredError, LLMResponseError


def product():
    return Product(
        id=1, name="测试-投放兜底", platform=Platform.DOUYIN, selling_points=[],
        creative_plans=[], performance_records=[], diagnoses=[],
    )


def test_seven_creative_tests_fall_back_without_exposing_validation(monkeypatch):
    item = product()
    content = service.generate_rule_based_ad_recommendation(item)["content"]
    content["creative_tests"] *= 7
    monkeypatch.setattr(service, "create_json_chat_completion", lambda *a, **kw: (content, {}))

    result = service.generate_ad_recommendation(item)

    assert result["source"] == "rules"
    service.AdRecommendationOutput.model_validate(result["content"])
    assert result["content"]["risk_controls"][-1] == "本次使用规则版建议，请人工核对预算和风险后再执行。"
    assert "validation" not in str(result).lower()
    assert "too_long" not in str(result)


@pytest.mark.parametrize("error", [LLMNotConfiguredError, LLMResponseError])
def test_provider_error_details_stay_out_of_business_content(monkeypatch, error):
    def fail(*args, **kwargs):
        raise error("upstream-secret-and-debug-details")
    monkeypatch.setattr(service, "generate_llm_ad_recommendation", fail)
    result = service.generate_ad_recommendation(product())
    assert result["source"] == "rules"
    assert "upstream-secret" not in str(result)


def test_old_records_are_sanitized_without_mutating_stored_content():
    content = {"risk_controls": ["先确认预算", "本次使用规则版兜底，原因：ValidationError private-input"], "objective": "测试"}
    original = deepcopy(content)
    now = datetime.now(UTC)
    response = AdRecommendationRead(
        id=1, product_id=1, source="rules", summary="测试", content=content,
        confirmation_status="pending", created_at=now, updated_at=now,
    )
    assert content == original
    assert response.content["risk_controls"][0] == "先确认预算"
    assert "private-input" not in response.model_dump_json()
    assert response.content["objective"] == "测试"
