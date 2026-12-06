"""Gestionnaire de connexions WebSocket pour la progression des jobs."""

import asyncio
import logging
from typing import Any

from fastapi import WebSocket

logger = logging.getLogger(__name__)


class ConnectionManager:
    """Maintenir les connexions WebSocket actives par job_id."""

    def __init__(self) -> None:
        self._connections: dict[str, list[WebSocket]] = {}
        self._lock = asyncio.Lock()

    async def connect(self, job_id: str, websocket: WebSocket) -> None:
        await websocket.accept()
        async with self._lock:
            if job_id not in self._connections:
                self._connections[job_id] = []
            self._connections[job_id].append(websocket)
        logger.info(f"WebSocket connectée pour job {job_id}")

    async def disconnect(self, job_id: str, websocket: WebSocket) -> None:
        async with self._lock:
            if job_id in self._connections:
                try:
                    self._connections[job_id].remove(websocket)
                except ValueError:
                    pass
                if not self._connections[job_id]:
                    del self._connections[job_id]
        logger.info(f"WebSocket déconnectée pour job {job_id}")

    async def broadcast(self, job_id: str, event: dict[str, Any]) -> None:
        async with self._lock:
            connections = list(self._connections.get(job_id, []))

        # Envoi hors du lock pour ne pas bloquer les autres jobs
        disconnected = []
        for ws in connections:
            try:
                await ws.send_json(event)
            except Exception as exc:
                logger.warning(f"Échec envoi WS job {job_id} : {exc}")
                disconnected.append(ws)

        if disconnected:
            async with self._lock:
                if job_id in self._connections:
                    for ws in disconnected:
                        try:
                            self._connections[job_id].remove(ws)
                        except ValueError:
                            pass
                    if not self._connections[job_id]:
                        del self._connections[job_id]


manager = ConnectionManager()
