from app.db.session import SessionLocal
from app.services.model_settings import read_model_settings, update_model_settings


# 测试用例
def test_read_model_settings():
    # 定义测试目标函数所需的参数
    # 调用测试目标函数
    result = read_model_settings()
    # 断言调用结果
    assert result.get("text").get("model") == "deepseek-flash"

def test_update_model_settings():
    # 定义测试目标函数所需的参数
    payload = {
        "text": {
            "base_url": "https://api.deepseek.com",
            "api_key": "sk-REDACTED",
            "model": "deepseek-flash",
        }
    }
    # 调用测试目标函数
    with SessionLocal() as db:
        result = update_model_settings(payload,db)
    # 断言调用结果
    assert result.get("text").get("model") == "deepseek-flash"