"""模型输出的格式兼容。

只修正无害的形状偏差：字符串字段收到字符串数组、数组字段收到单个字符串。
内容一个字都不改；类型对不上的其他情况仍交给 Pydantic 报错。
"""

from collections.abc import Iterable, Mapping
from typing import Any

_SENTENCE_ENDINGS = "。；;，,"


def join_text(value: Any) -> Any:
    """字符串字段收到字符串数组时，用“；”拼成一句；其他取值原样返回。"""
    if not isinstance(value, (list, tuple)):
        return value
    if not value or not all(isinstance(item, str) for item in value):
        return value
    parts = [item.strip().rstrip(_SENTENCE_ENDINGS) for item in value if item.strip()]
    if not parts:
        return ""
    return "；".join(parts) + "。"


def ensure_text_list(value: Any) -> Any:
    """数组字段收到单个字符串时包成一项，收到 null 时视为空数组；其他取值原样返回。"""
    if value is None:
        return []
    if isinstance(value, str):
        return [value] if value.strip() else []
    return value


def describe_format_fixes(
    raw: Any,
    *,
    text_fields: Iterable[str],
    list_fields: Iterable[str],
    known_fields: Iterable[str] | None = None,
    prefix: str = "",
) -> list[str]:
    """列出本次兼容处理改了哪些字段的形状，写进 provenance 便于排查提示词问题。"""
    if not isinstance(raw, Mapping):
        return []
    fixes: list[str] = []
    for field in text_fields:
        value = raw.get(field)
        if isinstance(value, (list, tuple)) and value and all(isinstance(item, str) for item in value):
            fixes.append(f"{prefix}{field}: 数组已合并为一句")
    for field in list_fields:
        value = raw.get(field)
        if isinstance(value, str) or (field in raw and value is None):
            fixes.append(f"{prefix}{field}: 已转为数组")
    if known_fields is not None:
        known = set(known_fields)
        for key in raw:
            if key not in known:
                fixes.append(f"{prefix}{key}: 多余字段已忽略")
    return fixes
