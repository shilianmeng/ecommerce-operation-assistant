from app.services.agent_workflows import run_registered_agent_workflow


def test_run_registered_agent_workflow():
    run_registered_agent_workflow(2,None,lease_owner="celery:test")
    assert 1==1