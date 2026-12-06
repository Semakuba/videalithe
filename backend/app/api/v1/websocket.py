"""Endpoint WebSocket pour suivre la progression d'un job."""

import logging

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from fastapi.encoders import jsonable_encoder

from app.api.v1.endpoints.jobs import _JOBS_LOCK, _JOBS_STORE
from app.services.websocket_manager import manager

logger = logging.getLogger(__name__)

router = APIRouter()


@router.websocket("/ws/jobs/{job_id}")
async def websocket_endpoint(websocket: WebSocket, job_id: str) -> None:
    """Suivre la progression d'un job en temps réel."""
    # Snapshot sous lock (correction race condition)
    async with _JOBS_LOCK:
        job_data = _JOBS_STORE.get(job_id)
        job_snapshot = dict(job_data) if job_data else None

    if job_snapshot is None:
        await websocket.accept()
        await websocket.close(code=4004, reason=f"Job '{job_id}' non trouvé")
        return

    await manager.connect(job_id, websocket)

    # Envoyer l'état initial (snapshot immutable)
    try:
        await websocket.send_json({
            "event": "JOB_STATE",
            "job_id": job_id,
            "status": job_snapshot["status"],
            "payload": jsonable_encoder(job_snapshot),
        })
    except Exception as exc:
        logger.warning(f"Échec envoi état initial : {exc}")

    try:
        while True:
            message = await websocket.receive_text()
            if message == "PING":
                await websocket.send_json({"event": "PONG"})
    except WebSocketDisconnect:
        await manager.disconnect(job_id, websocket)
    except Exception as exc:
        logger.error(f"Erreur WebSocket job {job_id} : {exc}")
        await manager.disconnect(job_id, websocket)
