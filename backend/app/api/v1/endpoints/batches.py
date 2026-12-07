"""Endpoints de gestion des batches d'analyses vidéo."""

import asyncio
import json
import logging
import shutil
import uuid
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from pydantic import BaseModel, Field

from app.api.v1.endpoints.jobs import (
    _BACKGROUND_TASKS,
    _JOBS_LOCK,
    _JOBS_STORE,
)
from app.schemas.job import JobResponse
from app.services.job_runner import TEMP_DIR, run_job

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/batches", tags=["Batches"])

BATCHES_DIR = TEMP_DIR.parent / "batches"
BATCHES_DIR.mkdir(parents=True, exist_ok=True)

_BATCH_LOCKS: dict[str, asyncio.Lock] = {}


class BatchOptions(BaseModel):
    frames_per_video: int = Field(12, ge=3, le=50)


class BatchCreate(BaseModel):
    urls: list[str] = Field(..., min_length=1, max_length=50)
    options: BatchOptions = Field(default_factory=BatchOptions)


class BatchResponse(BaseModel):
    batch_id: str
    total: int
    status: str
    jobs: list[JobResponse]
    options: BatchOptions = Field(default_factory=BatchOptions)
    created_at: str
    updated_at: str


def _batch_dir(batch_id: str) -> Path:
    return BATCHES_DIR / batch_id


def _save_batch_json(batch_id: str, data: dict) -> None:
    """Persister batch.json (atomique : tmp + rename)."""
    batch_dir = _batch_dir(batch_id)
    batch_dir.mkdir(parents=True, exist_ok=True)
    tmp = batch_dir / "batch.json.tmp"
    final = batch_dir / "batch.json"
    tmp.write_text(
        json.dumps(data, ensure_ascii=False, indent=2, default=str),
        encoding="utf-8",
    )
    tmp.replace(final)


def _save_job_json(batch_id: str, index: int, job_id: str, job_data: dict) -> None:
    """Persister un job immédiatement après sa complétion."""
    jobs_dir = _batch_dir(batch_id) / "jobs"
    jobs_dir.mkdir(parents=True, exist_ok=True)
    filepath = jobs_dir / f"{index:03d}_{job_id}.json"
    filepath.write_text(
        json.dumps(job_data, ensure_ascii=False, indent=2, default=str),
        encoding="utf-8",
    )


def _load_job_jsons(batch_id: str) -> list[dict]:
    """Charger tous les jobs persistés d'un batch."""
    jobs_dir = _batch_dir(batch_id) / "jobs"
    if not jobs_dir.exists():
        return []
    jobs = []
    for f in sorted(jobs_dir.glob("*.json")):
        try:
            jobs.append(json.loads(f.read_text(encoding="utf-8")))
        except Exception as exc:
            logger.warning(f"Erreur lecture {f}: {exc}")
    return jobs


def _build_queued_job_record(job_id: str, url: str, created_at: str) -> dict:
    return {
        "job_id": job_id,
        "status": "QUEUED",
        "url": url,
        "source": "url",
        "created_at": created_at,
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
        "title": None,
        "error": None,
        "original_filename": None,
    }


async def _run_batch_sequential(
    batch_id: str,
    items: list[tuple[int, str, str]],
) -> None:
    """Traite les jobs séquentiellement avec persistance incrémentale."""
    lock = _BATCH_LOCKS.setdefault(batch_id, asyncio.Lock())
    batch_dir = _batch_dir(batch_id)
    batch_json_path = batch_dir / "batch.json"
    batch_data = json.loads(batch_json_path.read_text(encoding="utf-8"))

    for index, job_id, url in items:
        jobs_dir = batch_dir / "jobs"
        existing = list(jobs_dir.glob(f"{index:03d}_*.json")) if jobs_dir.exists() else []
        if existing:
            try:
                persisted = json.loads(existing[0].read_text(encoding="utf-8"))
                if persisted.get("status") == "COMPLETED":
                    logger.info(f"Batch {batch_id}: job {index} déjà complété, skip")
                    continue
            except Exception:
                pass

        # S'assurer que le job existe dans _JOBS_STORE (ex: reprise après crash)
        async with _JOBS_LOCK:
            if job_id not in _JOBS_STORE:
                _JOBS_STORE[job_id] = _build_queued_job_record(
                    job_id,
                    url,
                    batch_data.get("created_at", datetime.now(timezone.utc).isoformat()),
                )

        try:
            async with lock:
                batch_data["status"] = "RUNNING"
                batch_data["current_job"] = job_id
                batch_data["updated_at"] = datetime.now(timezone.utc).isoformat()
                _save_batch_json(batch_id, batch_data)

            await run_job(job_id, _JOBS_LOCK, _JOBS_STORE)

            async with _JOBS_LOCK:
                job_result = dict(_JOBS_STORE.get(job_id, {}))

            if job_result:
                _save_job_json(batch_id, index, job_id, job_result)

            persisted_jobs = _load_job_jsons(batch_id)
            async with lock:
                batch_data["completed"] = sum(
                    1 for j in persisted_jobs if j.get("status") == "COMPLETED"
                )
                batch_data["failed"] = sum(
                    1 for j in persisted_jobs if j.get("status") == "FAILED"
                )
                batch_data["updated_at"] = datetime.now(timezone.utc).isoformat()
                _save_batch_json(batch_id, batch_data)

        except Exception as exc:
            logger.error(f"Batch {batch_id}: job {index} échoué: {exc}")
            async with _JOBS_LOCK:
                job_result = dict(
                    _JOBS_STORE.get(
                        job_id,
                        _build_queued_job_record(
                            job_id,
                            url,
                            batch_data.get("created_at", datetime.now(timezone.utc).isoformat()),
                        ),
                    )
                )
            job_result["status"] = "FAILED"
            job_result["error"] = str(exc)
            _save_job_json(batch_id, index, job_id, job_result)

            persisted_jobs = _load_job_jsons(batch_id)
            async with lock:
                batch_data["completed"] = sum(
                    1 for j in persisted_jobs if j.get("status") == "COMPLETED"
                )
                batch_data["failed"] = sum(
                    1 for j in persisted_jobs if j.get("status") == "FAILED"
                )
                batch_data["updated_at"] = datetime.now(timezone.utc).isoformat()
                _save_batch_json(batch_id, batch_data)

    # Statut final
    persisted_jobs = _load_job_jsons(batch_id)
    async with lock:
        completed = sum(1 for j in persisted_jobs if j.get("status") == "COMPLETED")
        failed = sum(1 for j in persisted_jobs if j.get("status") == "FAILED")
        batch_data["completed"] = completed
        batch_data["failed"] = failed
        total = batch_data["total"]
        if completed + failed == total:
            if failed == 0:
                batch_data["status"] = "COMPLETED"
            elif completed == 0:
                batch_data["status"] = "FAILED"
            else:
                batch_data["status"] = "PARTIAL_FAILED"
        else:
            batch_data["status"] = "INTERRUPTED"
        batch_data.pop("current_job", None)
        batch_data["updated_at"] = datetime.now(timezone.utc).isoformat()
        _save_batch_json(batch_id, batch_data)


@router.post("", response_model=BatchResponse, status_code=202)
async def create_batch(payload: BatchCreate) -> BatchResponse:
    """Créer un batch de N URLs (max 50)."""
    batch_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()

    batch_dir = _batch_dir(batch_id)
    (batch_dir / "jobs").mkdir(parents=True, exist_ok=True)

    job_ids: list[str] = []
    jobs_response: list[JobResponse] = []
    items: list[tuple[int, str, str]] = []

    for index, url in enumerate(payload.urls, start=1):
        job_id = str(uuid.uuid4())
        job_ids.append(job_id)
        items.append((index, job_id, url))
        job_record = _build_queued_job_record(job_id, url, now)
        job_record["options"] = payload.options.model_dump()
        async with _JOBS_LOCK:
            _JOBS_STORE[job_id] = job_record
        jobs_response.append(JobResponse(**job_record))

    batch_data = {
        "batch_id": batch_id,
        "total": len(payload.urls),
        "status": "QUEUED",
        "completed": 0,
        "failed": 0,
        "created_at": now,
        "updated_at": now,
        "urls": payload.urls,
        "job_ids": job_ids,
        "options": payload.options.model_dump(),
    }
    _save_batch_json(batch_id, batch_data)

    _BATCH_LOCKS[batch_id] = asyncio.Lock()
    task = asyncio.create_task(_run_batch_sequential(batch_id, items))
    _BACKGROUND_TASKS.add(task)
    task.add_done_callback(_BACKGROUND_TASKS.discard)

    return BatchResponse(
        batch_id=batch_id,
        total=len(payload.urls),
        status="QUEUED",
        jobs=jobs_response,
        options=payload.options,
        created_at=now,
        updated_at=now,
    )


@router.post("/upload", response_model=BatchResponse, status_code=202)
async def create_batch_upload(
    files: list[UploadFile] = File(...),
    options_json: str = Form("{}"),
) -> BatchResponse:
    """Créer un batch depuis N fichiers uploadés (max 20)."""
    if len(files) > 20:
        raise HTTPException(status_code=422, detail="Maximum 20 fichiers par lot.")
    if len(files) == 0:
        raise HTTPException(status_code=422, detail="Aucun fichier fourni.")

    try:
        options = BatchOptions(**json.loads(options_json))
    except Exception:
        options = BatchOptions()

    allowed_ext = {".mp4", ".mov", ".webm", ".mkv", ".avi"}
    max_size = 500 * 1024 * 1024  # 500 Mo

    batch_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    batch_dir = _batch_dir(batch_id)
    uploads_dir = batch_dir / "uploads"
    uploads_dir.mkdir(parents=True, exist_ok=True)
    (batch_dir / "jobs").mkdir(parents=True, exist_ok=True)

    job_ids: list[str] = []
    jobs_response: list[JobResponse] = []
    items: list[tuple[int, str, str]] = []
    urls: list[str] = []

    try:
        for index, file in enumerate(files, start=1):
            safe_name = Path(file.filename or f"file{index}").name
            ext = Path(safe_name).suffix.lower()
            if ext not in allowed_ext:
                raise HTTPException(
                    status_code=400,
                    detail=f"Extension '{ext}' non supportée pour '{safe_name}'.",
                )

            job_id = str(uuid.uuid4())
            dest_path = uploads_dir / f"{job_id}{ext}"

            # Streaming upload (chunks 1 MB)
            total_bytes = 0
            with open(dest_path, "wb") as buffer:
                while chunk := await file.read(1024 * 1024):
                    total_bytes += len(chunk)
                    if total_bytes > max_size:
                        buffer.close()
                        dest_path.unlink(missing_ok=True)
                        raise HTTPException(
                            status_code=413,
                            detail=f"Fichier '{safe_name}' trop volumineux (max 500 Mo).",
                        )
                    buffer.write(chunk)

            upload_url = f"upload://{safe_name}"
            job_record = _build_queued_job_record(job_id, upload_url, now)
            job_record["source"] = "upload"
            job_record["original_filename"] = safe_name
            job_record["file_path"] = str(dest_path)
            job_record["options"] = options.model_dump()

            async with _JOBS_LOCK:
                _JOBS_STORE[job_id] = job_record

            job_ids.append(job_id)
            urls.append(upload_url)
            items.append((index, job_id, upload_url))
            jobs_response.append(JobResponse(**job_record))
    except Exception:
        shutil.rmtree(batch_dir, ignore_errors=True)
        raise

    batch_data = {
        "batch_id": batch_id,
        "total": len(files),
        "status": "QUEUED",
        "completed": 0,
        "failed": 0,
        "created_at": now,
        "updated_at": now,
        "urls": urls,
        "job_ids": job_ids,
        "source": "upload",
        "options": options.model_dump(),
    }
    _save_batch_json(batch_id, batch_data)

    _BATCH_LOCKS[batch_id] = asyncio.Lock()
    task = asyncio.create_task(_run_batch_sequential(batch_id, items))
    _BACKGROUND_TASKS.add(task)
    task.add_done_callback(_BACKGROUND_TASKS.discard)

    return BatchResponse(
        batch_id=batch_id,
        total=len(files),
        status="QUEUED",
        jobs=jobs_response,
        options=options,
        created_at=now,
        updated_at=now,
    )


@router.get("/{batch_id}", response_model=BatchResponse)
async def get_batch(batch_id: str) -> BatchResponse:
    """Récupérer l'état du batch + tous les jobs persistés."""
    batch_json_path = _batch_dir(batch_id) / "batch.json"
    if not batch_json_path.exists():
        raise HTTPException(status_code=404, detail=f"Batch '{batch_id}' non trouvé.")

    batch_data = json.loads(batch_json_path.read_text(encoding="utf-8"))
    persisted_jobs = _load_job_jsons(batch_id)

    all_jobs: list[JobResponse] = []
    for job_id, url in zip(batch_data.get("job_ids", []), batch_data.get("urls", [])):
        persisted = next((j for j in persisted_jobs if j.get("job_id") == job_id), None)
        if persisted:
            all_jobs.append(JobResponse(**persisted))
        else:
            async with _JOBS_LOCK:
                live = _JOBS_STORE.get(job_id)
            if live:
                all_jobs.append(JobResponse(**live))
            else:
                all_jobs.append(
                    JobResponse(
                        **_build_queued_job_record(job_id, url, batch_data["created_at"])
                    )
                )

    return BatchResponse(
        batch_id=batch_id,
        total=batch_data["total"],
        status=batch_data["status"],
        jobs=all_jobs,
        options=BatchOptions(**batch_data["options"]) if batch_data.get("options") else BatchOptions(),
        created_at=batch_data["created_at"],
        updated_at=batch_data["updated_at"],
    )


@router.post("/{batch_id}/resume", status_code=202)
async def resume_batch(batch_id: str) -> dict:
    """Reprendre un batch INTERRUPTED (jobs manquants uniquement)."""
    batch_json_path = _batch_dir(batch_id) / "batch.json"
    if not batch_json_path.exists():
        raise HTTPException(status_code=404, detail=f"Batch '{batch_id}' non trouvé.")

    batch_data = json.loads(batch_json_path.read_text(encoding="utf-8"))
    if batch_data["status"] not in ("INTERRUPTED", "FAILED", "PARTIAL_FAILED"):
        raise HTTPException(
            status_code=400,
            detail=f"Batch status '{batch_data['status']}' ne peut pas être repris.",
        )

    persisted = _load_job_jsons(batch_id)
    completed_ids = {j["job_id"] for j in persisted if j.get("status") == "COMPLETED"}

    remaining_items: list[tuple[int, str, str]] = [
        (index, jid, url)
        for index, (jid, url) in enumerate(
            zip(batch_data["job_ids"], batch_data["urls"]),
            start=1,
        )
        if jid not in completed_ids
    ]

    if not remaining_items:
        raise HTTPException(status_code=400, detail="Tous les jobs sont déjà complétés.")

    _BATCH_LOCKS[batch_id] = asyncio.Lock()
    task = asyncio.create_task(_run_batch_sequential(batch_id, remaining_items))
    _BACKGROUND_TASKS.add(task)
    task.add_done_callback(_BACKGROUND_TASKS.discard)

    return {
        "batch_id": batch_id,
        "resumed_from": len(completed_ids),
        "remaining": len(remaining_items),
    }


@router.get("/{batch_id}/export")
async def export_batch(batch_id: str) -> dict:
    """Export JSON agrégé (fonctionne quel que soit le statut)."""
    batch_json_path = _batch_dir(batch_id) / "batch.json"
    if not batch_json_path.exists():
        raise HTTPException(status_code=404, detail=f"Batch '{batch_id}' non trouvé.")

    batch_data = json.loads(batch_json_path.read_text(encoding="utf-8"))
    persisted_jobs = _load_job_jsons(batch_id)

    return {
        "batch_id": batch_id,
        "batch_status": batch_data["status"],
        "total": batch_data["total"],
        "completed": batch_data.get("completed", 0),
        "failed": batch_data.get("failed", 0),
        "created_at": batch_data["created_at"],
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "videos": persisted_jobs,
    }
