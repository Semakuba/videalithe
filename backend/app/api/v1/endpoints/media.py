"""Endpoints de serving des médias (audio, frames)."""

import logging
from pathlib import Path

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse

from app.api.v1.endpoints.jobs import _JOBS_LOCK, _JOBS_STORE
from app.services.job_runner import TEMP_DIR

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/jobs", tags=["Media"])


def _validate_path(requested_path: str, base_dir: Path) -> Path:
    """Valider qu'un chemin est bien dans base_dir (anti path traversal)."""
    resolved = Path(requested_path).resolve()
    base_resolved = base_dir.resolve()
    if not resolved.is_relative_to(base_resolved):
        raise HTTPException(status_code=403, detail="Accès refusé.")
    if not resolved.exists():
        raise HTTPException(status_code=404, detail="Fichier introuvable.")
    return resolved


@router.get("/{job_id}/audio")
async def get_job_audio(job_id: str) -> FileResponse:
    """Servir le fichier WAV d'un job."""
    async with _JOBS_LOCK:
        job = _JOBS_STORE.get(job_id)
    if not job or not job.get("audio_path"):
        raise HTTPException(status_code=404, detail="Audio introuvable pour ce job.")

    audio_path = _validate_path(job["audio_path"], TEMP_DIR)
    return FileResponse(
        path=audio_path,
        media_type="audio/wav",
        filename=f"{job_id}.wav",
        headers={"Cache-Control": "private, max-age=3600"},
    )


@router.get("/{job_id}/media/{frame_index}")
async def get_job_frame(job_id: str, frame_index: int) -> FileResponse:
    """Servir une frame WebP d'un job."""
    async with _JOBS_LOCK:
        job = _JOBS_STORE.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job introuvable.")

    frames = job.get("frames") or []
    if frame_index < 0 or frame_index >= len(frames):
        raise HTTPException(status_code=404, detail="Frame introuvable.")

    frame_path = _validate_path(frames[frame_index], TEMP_DIR)
    return FileResponse(
        path=frame_path,
        media_type="image/webp",
        filename=f"{job_id}_frame_{frame_index}.webp",
        headers={"Cache-Control": "private, max-age=3600"},
    )


@router.get("/{job_id}/scenes/{scene_index}/thumbnail")
async def get_scene_thumbnail(job_id: str, scene_index: int) -> FileResponse:
    """Servir la thumbnail d'une scène (frame représentative)."""
    async with _JOBS_LOCK:
        job = _JOBS_STORE.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job introuvable.")

    scenes = job.get("scenes") or []
    if scene_index < 0 or scene_index >= len(scenes):
        raise HTTPException(status_code=404, detail="Scène introuvable.")

    frame_path = _validate_path(scenes[scene_index]["frame_path"], TEMP_DIR)
    return FileResponse(
        path=frame_path,
        media_type="image/webp",
        filename=f"{job_id}_scene_{scene_index}.webp",
        headers={"Cache-Control": "private, max-age=3600"},
    )
