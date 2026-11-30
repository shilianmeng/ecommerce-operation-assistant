from app.services.llm import create_json_chat_completion


def test_create_json_chat_completion():
    messages = [
        {
            "role": "system",
            "content": "你是幽默的聊天助手，能够敏锐从用户的问题中分析用户的心理状态，并给出幽默的回复,返回结果必须是JSON格式"
        },
        {
            "role": "user",
            "content": "今天又是一个周一"
        },
    ]
    parsed,response_json = create_json_chat_completion(messages)
    assert parsed is not None
