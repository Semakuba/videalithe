"""Tests WebSocket avec TestClient FastAPI."""

import pytest
from fastapi.testclient import TestClient
from fastapi.websockets import WebSocketDisconnect

from app.main import app


def test_websocket_unknown_job_returns_4004() -> None:
    client = TestClient(app)
    with pytest.raises(WebSocketDisconnect) as exc_info:
        with client.websocket_connect("/api/v1/ws/jobs/fake-uuid-12345") as ws:
            ws.receive_json()
    print(f"Received code: {exc_info.value.code}")
    assert exc_info.value.code == 4004


def test_websocket_ping_pong() -> None:
    client = TestClient(app)
    response = client.post(
        "/api/v1/jobs",
        json={"url": "https://www.youtube.com/watch?v=jNQXAC9IVRw"},
    )
    assert response.status_code == 202
    job_id = response.json()["job_id"]

    with client.websocket_connect(f"/api/v1/ws/jobs/{job_id}") as ws:
        initial = ws.receive_json()
        assert initial["event"] == "JOB_STATE"
        assert initial["job_id"] == job_id

        ws.send_text("PING")
        pong = ws.receive_json()
        assert pong["event"] == "PONG"
