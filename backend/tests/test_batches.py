"""Tests des endpoints batch (/api/v1/batches) et persistance incrémentale."""

import asyncio
import json
from datetime import datetime, timezone

import pytest
from fastapi.testclient import TestClient

from app.api.v1.endpoints import batches as batches_module
from app.main import app

client = TestClient(app)


def test_create_batch_returns_202(tmp_path, monkeypatch) -> None:
    monkeypatch.setattr(batches_module, "BATCHES_DIR", tmp_path)

    async def fake_run_job(job_id: str, lock, store) -> None:
        async with lock:
            store[job_id]["status"] = "COMPLETED"

    monkeypatch.setattr(batches_module, "run_job", fake_run_job)

    res = client.post(
        "/api/v1/batches",
        json={
            "urls": [
                "https://www.youtube.com/watch?v=jNQXAC9IVRw",
                "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
            ]
        },
    )
    assert res.status_code == 202
    data = res.json()
    assert data["total"] == 2
    assert data["status"] == "QUEUED"
    assert len(data["jobs"]) == 2
    assert (tmp_path / data["batch_id"] / "batch.json").exists()


def test_create_batch_max_50_urls() -> None:
    urls = [f"https://www.youtube.com/watch?v=vid{i:03d}" for i in range(51)]
    res = client.post("/api/v1/batches", json={"urls": urls})
    assert res.status_code == 422


def test_get_batch_returns_status(tmp_path, monkeypatch) -> None:
    monkeypatch.setattr(batches_module, "BATCHES_DIR", tmp_path)

    async def fake_run_job(job_id: str, lock, store) -> None:
        async with lock:
            store[job_id]["status"] = "COMPLETED"

    monkeypatch.setattr(batches_module, "run_job", fake_run_job)

    create_res = client.post(
        "/api/v1/batches",
        json={"urls": ["https://www.youtube.com/watch?v=jNQXAC9IVRw"]},
    )
    batch_id = create_res.json()["batch_id"]

    get_res = client.get(f"/api/v1/batches/{batch_id}")
    assert get_res.status_code == 200
    data = get_res.json()
    assert data["batch_id"] == batch_id
    assert data["total"] == 1
    assert len(data["jobs"]) == 1


@pytest.mark.asyncio
async def test_batch_persists_jobs_incrementally(tmp_path, monkeypatch) -> None:
    monkeypatch.setattr(batches_module, "BATCHES_DIR", tmp_path)
    batches_module._JOBS_STORE.clear()

    async def fake_run_job(job_id: str, lock, store) -> None:
        async with lock:
            store[job_id]["status"] = "COMPLETED"
            store[job_id]["title"] = f"Title {job_id[:6]}"

    monkeypatch.setattr(batches_module, "run_job", fake_run_job)

    batch_id = "batch-incremental-test"
    now = datetime.now(timezone.utc).isoformat()
    urls = [
        "https://www.youtube.com/watch?v=vid001",
        "https://www.youtube.com/watch?v=vid002",
        "https://www.youtube.com/watch?v=vid003",
    ]
    job_ids = ["job-1", "job-2", "job-3"]

    batches_module._save_batch_json(
        batch_id,
        {
            "batch_id": batch_id,
            "total": 3,
            "status": "QUEUED",
            "completed": 0,
            "failed": 0,
            "created_at": now,
            "updated_at": now,
            "urls": urls,
            "job_ids": job_ids,
        },
    )
    batches_module._BATCH_LOCKS[batch_id] = asyncio.Lock()

    items = list(zip(range(1, 4), job_ids, urls))
    await batches_module._run_batch_sequential(batch_id, items)

    job_files = sorted((tmp_path / batch_id / "jobs").glob("*.json"))
    assert [f.name for f in job_files] == [
        "001_job-1.json",
        "002_job-2.json",
        "003_job-3.json",
    ]
    batch_data = json.loads((tmp_path / batch_id / "batch.json").read_text(encoding="utf-8"))
    assert batch_data["status"] == "COMPLETED"
    assert batch_data["completed"] == 3
    assert batch_data["failed"] == 0


def test_resume_interrupted_batch(tmp_path, monkeypatch) -> None:
    monkeypatch.setattr(batches_module, "BATCHES_DIR", tmp_path)
    batches_module._JOBS_STORE.clear()

    async def fake_run_job(job_id: str, lock, store) -> None:
        async with lock:
            store[job_id]["status"] = "COMPLETED"

    monkeypatch.setattr(batches_module, "run_job", fake_run_job)

    batch_id = "batch-interrupted-test"
    now = datetime.now(timezone.utc).isoformat()
    urls = [
        "https://www.youtube.com/watch?v=vid001",
        "https://www.youtube.com/watch?v=vid002",
        "https://www.youtube.com/watch?v=vid003",
    ]
    job_ids = ["job-1", "job-2", "job-3"]

    batches_module._save_batch_json(
        batch_id,
        {
            "batch_id": batch_id,
            "total": 3,
            "status": "INTERRUPTED",
            "completed": 1,
            "failed": 0,
            "created_at": now,
            "updated_at": now,
            "urls": urls,
            "job_ids": job_ids,
        },
    )
    # Simuler 1 seul job déjà persisté avant le crash
    job1_data = batches_module._build_queued_job_record("job-1", urls[0], now)
    job1_data["status"] = "COMPLETED"
    batches_module._save_job_json(batch_id, 1, "job-1", job1_data)

    res = client.post(f"/api/v1/batches/{batch_id}/resume")
    assert res.status_code == 202
    data = res.json()
    assert data == {"batch_id": batch_id, "resumed_from": 1, "remaining": 2}


def test_export_partial_batch(tmp_path, monkeypatch) -> None:
    monkeypatch.setattr(batches_module, "BATCHES_DIR", tmp_path)

    batch_id = "batch-partial-export"
    now = datetime.now(timezone.utc).isoformat()
    urls = [
        "https://www.youtube.com/watch?v=vid001",
        "https://www.youtube.com/watch?v=vid002",
    ]
    job_ids = ["job-1", "job-2"]

    batches_module._save_batch_json(
        batch_id,
        {
            "batch_id": batch_id,
            "total": 2,
            "status": "INTERRUPTED",
            "completed": 1,
            "failed": 0,
            "created_at": now,
            "updated_at": now,
            "urls": urls,
            "job_ids": job_ids,
        },
    )
    job1_data = batches_module._build_queued_job_record("job-1", urls[0], now)
    job1_data["status"] = "COMPLETED"
    job1_data["title"] = "Vidéo 1"
    batches_module._save_job_json(batch_id, 1, "job-1", job1_data)

    res = client.get(f"/api/v1/batches/{batch_id}/export")
    assert res.status_code == 200
    data = res.json()
    assert data["batch_id"] == batch_id
    assert data["batch_status"] == "INTERRUPTED"
    assert data["total"] == 2
    assert data["completed"] == 1
    assert "exported_at" in data
    assert len(data["videos"]) == 1
    assert data["videos"][0]["title"] == "Vidéo 1"


def test_create_batch_upload_returns_202(tmp_path, monkeypatch) -> None:
    monkeypatch.setattr(batches_module, "BATCHES_DIR", tmp_path)

    async def fake_run_job(job_id: str, lock, store) -> None:
        async with lock:
            store[job_id]["status"] = "COMPLETED"

    monkeypatch.setattr(batches_module, "run_job", fake_run_job)

    files = [
        ("files", ("clip1.mp4", b"fake mp4 data 1", "video/mp4")),
        ("files", ("clip2.mov", b"fake mov data 2", "video/quicktime")),
    ]
    res = client.post("/api/v1/batches/upload", files=files)
    assert res.status_code == 202
    data = res.json()
    assert data["total"] == 2
    assert data["status"] == "QUEUED"
    assert len(data["jobs"]) == 2
    assert all(job["source"] == "upload" for job in data["jobs"])
    assert (tmp_path / data["batch_id"] / "batch.json").exists()


def test_create_batch_upload_max_20_files(tmp_path, monkeypatch) -> None:
    monkeypatch.setattr(batches_module, "BATCHES_DIR", tmp_path)

    files = [
        ("files", (f"clip{i}.mp4", b"data", "video/mp4")) for i in range(21)
    ]
    res = client.post("/api/v1/batches/upload", files=files)
    assert res.status_code == 422


def test_create_batch_upload_invalid_extension(tmp_path, monkeypatch) -> None:
    monkeypatch.setattr(batches_module, "BATCHES_DIR", tmp_path)

    files = [("files", ("document.pdf", b"%PDF-1.4", "application/pdf"))]
    res = client.post("/api/v1/batches/upload", files=files)
    assert res.status_code == 400
