"""Tests de l'endpoint POST /api/v1/feedback."""

from fastapi.testclient import TestClient

from app.api.v1.endpoints import feedback as feedback_module
from app.main import app

client = TestClient(app)


def test_submit_feedback_success(tmp_path, monkeypatch) -> None:
    monkeypatch.setattr(feedback_module, "FEEDBACK_DIR", tmp_path)

    res = client.post(
        "/api/v1/feedback",
        json={
            "type": "praise",
            "message": "Super pipeline d'analyse !",
            "sentiment": "positive",
            "context": {"page": "results"},
            "user_agent": "pytest",
        },
    )
    assert res.status_code == 201
    data = res.json()
    assert "id" in data
    assert "received_at" in data
    files = list(tmp_path.glob("*.json"))
    assert len(files) == 1


def test_submit_feedback_validation_error() -> None:
    res = client.post(
        "/api/v1/feedback",
        json={"type": "invalid_type", "message": ""},
    )
    assert res.status_code == 422
