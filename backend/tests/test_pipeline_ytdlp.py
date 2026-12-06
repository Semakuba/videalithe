import asyncio
import subprocess
from pathlib import Path

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_create_job_returns_202(client: AsyncClient, sample_youtube_url: str) -> None:
    """Vérifier que la création d'un job avec une URL valide retourne 202 et un job_id."""
    response = await client.post("/api/v1/jobs", json={"url": sample_youtube_url})
    assert response.status_code == 202
    data = response.json()
    assert "job_id" in data
    assert data["status"] == "QUEUED"
    assert data["url"] == sample_youtube_url


@pytest.mark.asyncio
async def test_get_job_returns_404_for_unknown_id(client: AsyncClient) -> None:
    """Vérifier qu'un identifiant inexistant retourne une erreur HTTP 404."""
    response = await client.get("/api/v1/jobs/non-existent-uuid-12345")
    assert response.status_code == 404
    data = response.json()
    assert "detail" in data


@pytest.mark.flaky(reruns=2, reruns_delay=10)
@pytest.mark.asyncio
async def test_full_ingestion_pipeline(client: AsyncClient) -> None:
    """Tester le cycle complet d'ingestion asynchrone avec yt-dlp et extraction audio."""
    short_youtube_url = "https://www.youtube.com/watch?v=jNQXAC9IVRw"
    post_res = await client.post("/api/v1/jobs", json={"url": short_youtube_url})
    assert post_res.status_code == 202
    job_id = post_res.json()["job_id"]

    data = {}
    for _ in range(180):
        await asyncio.sleep(1)
        poll_res = await client.get(f"/api/v1/jobs/{job_id}")
        data = poll_res.json()
        if data.get("status") in ("COMPLETED", "FAILED"):
            break

    assert data.get("status") == "COMPLETED", f"Le job a échoué : {data.get('error')}"
    assert data.get("title") is not None
    assert data.get("file_path") is not None

    file_path = Path(data["file_path"])
    assert file_path.exists(), f"Le fichier vidéo n'existe pas : {file_path}"
    assert file_path.stat().st_size > 0, "Le fichier vidéo téléchargé est vide"

    assert data.get("audio_path") is not None, "audio_path doit être renseigné"
    audio_file = Path(data["audio_path"])
    assert audio_file.exists(), f"Le fichier WAV n'existe pas : {audio_file}"
    assert audio_file.stat().st_size > 0, "Le fichier WAV est vide"

    ffprobe_result = subprocess.run(
        [
            "ffprobe", "-v", "error", "-show_entries",
            "stream=sample_rate,channels,codec_name",
            "-of", "default=noprint_wrappers=1", str(audio_file),
        ],
        capture_output=True, text=True, timeout=30,
    )
    assert ffprobe_result.returncode == 0, f"ffprobe failed: {ffprobe_result.stderr}"
    assert "sample_rate=16000" in ffprobe_result.stdout, f"Sample rate incorrect: {ffprobe_result.stdout}"
    assert "channels=1" in ffprobe_result.stdout, f"Channels incorrect: {ffprobe_result.stdout}"
    assert "codec_name=pcm_s16le" in ffprobe_result.stdout, f"Codec incorrect: {ffprobe_result.stdout}"

    assert data.get("transcript") is not None
    assert isinstance(data["transcript"], list)
    assert data.get("language") is not None
    assert data.get("duration") is not None
    assert data["duration"] > 0


@pytest.mark.asyncio
async def test_full_pipeline_with_speech(client: AsyncClient) -> None:
    """Test d'intégration : pipeline complet avec vidéo YouTube contenant de la parole."""
    url_with_speech = "https://www.youtube.com/watch?v=jNQXAC9IVRw"
    response = await client.post("/api/v1/jobs", json={"url": url_with_speech})
    assert response.status_code == 202
    job_id = response.json()["job_id"]

    data = {}
    for _ in range(180):
        await asyncio.sleep(1)
        r = await client.get(f"/api/v1/jobs/{job_id}")
        data = r.json()
        if data["status"] in ("COMPLETED", "FAILED"):
            break

    assert data["status"] == "COMPLETED", f"Job failed: {data.get('error')}"
    assert data["transcript"] is not None
    assert len(data["transcript"]) > 0
    assert data["language"] == "en"
    assert data["duration"] > 10.0

    full_text = " ".join(seg["word"] for seg in data["transcript"])
    print(f"\n[test_full_pipeline_with_speech] Transcript : {full_text}")
    assert len(full_text) > 20
