"""Tests des endpoints de serving média (audio, frames, scene thumbnails)."""

from datetime import datetime, timezone
from pathlib import Path

from fastapi.testclient import TestClient

from app.api.v1.endpoints.jobs import _JOBS_STORE
from app.main import app
from app.services.job_runner import TEMP_DIR

client = TestClient(app)


def test_media_endpoints_and_path_traversal_guard(tmp_path: Path) -> None:
    job_id = "test-media-job-001"
    media_dir = TEMP_DIR / f"{job_id}_test"
    media_dir.mkdir(parents=True, exist_ok=True)
    audio_file = media_dir / "audio.wav"
    frame_file = media_dir / "frame_0.webp"
    scene_file = media_dir / "scene_0.webp"
    audio_file.write_bytes(b"RIFF\x00\x00\x00\x00WAVEfmt ")
    frame_file.write_bytes(b"RIFF\x00\x00\x00\x00WEBPVP8 ")
    scene_file.write_bytes(b"RIFF\x00\x00\x00\x00WEBPVP8 ")

    outside_file = tmp_path / "secret.wav"
    outside_file.write_bytes(b"secret")

    _JOBS_STORE[job_id] = {
        "job_id": job_id,
        "status": "COMPLETED",
        "url": "https://www.youtube.com/watch?v=jNQXAC9IVRw",
        "source": "url",
        "original_filename": None,
        "created_at": datetime.now(timezone.utc),
        "audio_path": str(audio_file),
        "audio_url": f"/api/v1/jobs/{job_id}/audio",
        "frames": [str(frame_file)],
        "frame_urls": [f"/api/v1/jobs/{job_id}/media/0"],
        "scenes": [
            {
                "scene_index": 0,
                "start": 0.0,
                "end": 1.0,
                "frame_path": str(scene_file),
                "thumbnail_url": f"/api/v1/jobs/{job_id}/scenes/0/thumbnail",
                "colors": ["#0C0D14"],
            }
        ],
    }

    try:
        r_audio = client.get(f"/api/v1/jobs/{job_id}/audio")
        assert r_audio.status_code == 200
        assert r_audio.headers["content-type"].startswith("audio/wav")

        r_frame = client.get(f"/api/v1/jobs/{job_id}/media/0")
        assert r_frame.status_code == 200
        assert r_frame.headers["content-type"].startswith("image/webp")

        r_scene = client.get(f"/api/v1/jobs/{job_id}/scenes/0/thumbnail")
        assert r_scene.status_code == 200
        assert r_scene.headers["content-type"].startswith("image/webp")

        assert client.get(f"/api/v1/jobs/{job_id}/media/99").status_code == 404
        assert client.get(f"/api/v1/jobs/{job_id}/scenes/99/thumbnail").status_code == 404

        # Protection path traversal (fichier hors TEMP_DIR -> 403)
        _JOBS_STORE[job_id]["audio_path"] = str(outside_file)
        assert client.get(f"/api/v1/jobs/{job_id}/audio").status_code == 403
    finally:
        _JOBS_STORE.pop(job_id, None)
        for p in (audio_file, frame_file, scene_file):
            if p.exists():
                p.unlink()
        if media_dir.exists():
            media_dir.rmdir()
