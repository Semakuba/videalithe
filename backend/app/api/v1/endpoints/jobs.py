import asyncio
import os
from pathlib import Path
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, File, HTTPException, UploadFile, status
from fastapi.encoders import jsonable_encoder

from app.core.config import settings
from app.schemas.job import JobCreate, JobResponse
from app.services.job_runner import TEMP_DIR, run_job
from app.services.websocket_manager import manager as ws_manager

router = APIRouter(prefix="/jobs", tags=["Jobs"])

# Stockage en mémoire volatil (temporaire, remplacé ultérieurement par une persistance DB)
_JOBS_STORE: dict[str, dict] = {}

# Mutex pour les mutations du store (sécurité concurrent access)
_JOBS_LOCK = asyncio.Lock()

# Registre des tâches de fond — empêche le GC de détruire les Tasks en cours.
# asyncio.create_task() ne garde qu'une référence faible ; sans ce set, le GC peut
# interrompre une tâche silencieusement (cf. doc Python asyncio.create_task).
_BACKGROUND_TASKS: set[asyncio.Task] = set()


@router.post("", response_model=JobResponse, status_code=status.HTTP_202_ACCEPTED)
async def create_job(payload: JobCreate) -> JobResponse:
    """Enregistrer un job d'ingestion vidéo et le placer en file d'attente."""
    job_id = str(uuid.uuid4())
    job_record: dict = {
        "job_id": job_id,
        "status": "QUEUED",
        "url": str(payload.url),
        "source": "url",
        "original_filename": None,
        "created_at": datetime.now(timezone.utc),
        "title": None,
        "file_path": None,
        "audio_path": None,
        "transcript": None,
        "language": None,
        "duration": None,
        "frames": None,
        "scenes": None,
        "scene_count": None,
        "motion_segments": None,
        "dominant_easing": None,
        "ai_synthesis": None,
        "ai_model_used": None,
        "ai_skipped_reason": None,
        "error": None,
    }

    async with _JOBS_LOCK:
        _JOBS_STORE[job_id] = job_record

    await ws_manager.broadcast(job_id, {
        "event": "JOB_QUEUED",
        "job_id": job_id,
        "status": "QUEUED",
        "payload": jsonable_encoder(job_record),
    })

    # Lance la tâche asynchrone sans bloquer la réponse 202
    task = asyncio.create_task(run_job(job_id, _JOBS_LOCK, _JOBS_STORE))
    _BACKGROUND_TASKS.add(task)
    task.add_done_callback(_BACKGROUND_TASKS.discard)

    return JobResponse(**job_record)


@router.get("/{job_id}", response_model=JobResponse)
async def get_job(job_id: str) -> JobResponse:
    """Récupérer l'état d'un job existant."""
    async with _JOBS_LOCK:
        job = _JOBS_STORE.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail=f"Job '{job_id}' non trouvé.")
    return JobResponse(**job)


@router.post("/upload", response_model=JobResponse, status_code=status.HTTP_202_ACCEPTED)
async def create_job_from_upload(file: UploadFile = File(...)) -> JobResponse:
    """Créer un job d'analyse depuis un fichier vidéo uploadé."""
    safe_filename = Path(file.filename or "upload").name
    # 1. Valider l'extension
    ext = os.path.splitext(safe_filename)[1].lower()
    if ext not in settings.ALLOWED_VIDEO_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Extension '{ext}' non supportée. Extensions valides : {settings.ALLOWED_VIDEO_EXTENSIONS}",
        )

    # 2. Générer job_id et chemin
    job_id = str(uuid.uuid4())
    uploads_dir = TEMP_DIR / "uploads"
    uploads_dir.mkdir(parents=True, exist_ok=True)
    dest_path = uploads_dir / f"{job_id}{ext}"

    # 3. Sauvegarder le fichier (en streaming par chunks de 1 MB)
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    total_bytes = 0
    try:
        with open(dest_path, "wb") as buffer:
            while chunk := await file.read(1024 * 1024):
                total_bytes += len(chunk)
                if total_bytes > max_bytes:
                    buffer.close()
                    dest_path.unlink(missing_ok=True)
                    raise HTTPException(
                        status_code=413,
                        detail=f"Fichier trop volumineux (max {settings.MAX_UPLOAD_SIZE_MB} MB)",
                    )
                buffer.write(chunk)
    except HTTPException:
        raise
    except Exception as exc:
        dest_path.unlink(missing_ok=True)
        raise HTTPException(status_code=500, detail=f"Erreur upload : {exc}")

    # 4. Créer le job_record
    job_record: dict = {
        "job_id": job_id,
        "status": "QUEUED",
        "url": f"upload://{safe_filename}",
        "source": "upload",
        "original_filename": safe_filename,
        "created_at": datetime.now(timezone.utc),
        "title": None,
        "file_path": str(dest_path),
        "error": None,
        "audio_path": None,
        "transcript": None,
        "language": None,
        "duration": None,
        "frames": None,
        "scenes": None,
        "scene_count": None,
        "motion_segments": None,
        "dominant_easing": None,
        "ai_synthesis": None,
        "ai_model_used": None,
        "ai_skipped_reason": None,
    }

    async with _JOBS_LOCK:
        _JOBS_STORE[job_id] = job_record

    await ws_manager.broadcast(job_id, {
        "event": "JOB_QUEUED",
        "job_id": job_id,
        "status": "QUEUED",
        "payload": jsonable_encoder(job_record),
    })

    # 5. Lancer le pipeline
    task = asyncio.create_task(run_job(job_id, _JOBS_LOCK, _JOBS_STORE))
    _BACKGROUND_TASKS.add(task)
    task.add_done_callback(_BACKGROUND_TASKS.discard)

    return JobResponse(**job_record)
