"""Tests d'upload de vidéo locale."""
import asyncio
from pathlib import Path

import pytest

FIXTURE_VIDEO = Path(__file__).parent / "fixtures" / "sample_video.mp4"


@pytest.mark.asyncio
async def test_upload_video_local(client) -> None:
    """Uploader une vidéo locale et vérifier le pipeline complet."""
    if not FIXTURE_VIDEO.exists():
        pytest.skip("Fixture sample_video.mp4 non disponible")

    with open(FIXTURE_VIDEO, "rb") as f:
        response = await client.post(
            "/api/v1/jobs/upload",
            files={"file": ("test_video.mp4", f, "video/mp4")},
        )

    assert response.status_code == 202
    data = response.json()
    assert data["source"] == "upload"
    assert data["original_filename"] == "test_video.mp4"
    assert data["status"] == "QUEUED"
    job_id = data["job_id"]

    # Attendre COMPLETED (timeout 180s)
    for _ in range(180):
        await asyncio.sleep(1)
        r = await client.get(f"/api/v1/jobs/{job_id}")
        data = r.json()
        if data["status"] in ("COMPLETED", "FAILED"):
            break

    assert data["status"] == "COMPLETED", f"Job failed: {data.get('error')}"
    assert data["file_path"] is not None
    assert Path(data["file_path"]).exists()
    assert data["audio_path"] is not None


@pytest.mark.asyncio
async def test_upload_invalid_extension(client) -> None:
    """Uploader un fichier avec mauvaise extension doit retourner 400."""
    response = await client.post(
        "/api/v1/jobs/upload",
        files={"file": ("test.txt", b"fake content", "text/plain")},
    )
    assert response.status_code == 400
    assert "non supportée" in response.json()["detail"]
