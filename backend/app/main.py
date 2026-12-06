import asyncio
import json
import logging
from contextlib import asynccontextmanager
from datetime import datetime, timezone

from apscheduler.schedulers.background import BackgroundScheduler
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.endpoints.admin import router as admin_router
from app.api.v1.endpoints.batches import BATCHES_DIR, router as batches_router
from app.api.v1.endpoints.feedback import router as feedback_router
from app.api.v1.endpoints.jobs import router as jobs_router
from app.api.v1.endpoints.media import router as media_router
from app.api.v1.websocket import router as ws_router
from app.core.config import settings
from app.services.updater import run_weekly_update, update_ytdlp

logger = logging.getLogger(__name__)

_scheduler: BackgroundScheduler | None = None
_STARTUP_TASKS: set[asyncio.Task] = set()


@asynccontextmanager
async def lifespan(app: FastAPI):
    global _scheduler
    from app.services.transcriber import _get_model

    # Détection des batches INTERRUPTED (crash au démarrage précédent)
    if BATCHES_DIR.exists():
        for batch_dir in BATCHES_DIR.iterdir():
            if not batch_dir.is_dir():
                continue
            batch_json = batch_dir / "batch.json"
            if batch_json.exists():
                try:
                    data = json.loads(batch_json.read_text(encoding="utf-8"))
                    if data.get("status") == "RUNNING":
                        data["status"] = "INTERRUPTED"
                        data["updated_at"] = datetime.now(timezone.utc).isoformat()
                        batch_json.write_text(
                            json.dumps(data, ensure_ascii=False, indent=2),
                            encoding="utf-8",
                        )
                        logger.warning(
                            f"Batch {data.get('batch_id')} marqué INTERRUPTED (crash détecté)"
                        )
                except Exception as exc:
                    logger.error(f"Erreur détection batch: {exc}")

    startup_task = asyncio.create_task(asyncio.to_thread(update_ytdlp))
    _STARTUP_TASKS.add(startup_task)
    startup_task.add_done_callback(_STARTUP_TASKS.discard)

    # Précharge Whisper en background (évite 30-60s au premier job)
    preload_task = asyncio.create_task(asyncio.to_thread(_get_model))
    _STARTUP_TASKS.add(preload_task)
    preload_task.add_done_callback(_STARTUP_TASKS.discard)

    _scheduler = BackgroundScheduler()
    _scheduler.add_job(run_weekly_update, "interval", days=7, id="ytdlp_weekly_update")
    _scheduler.start()
    yield
    if _scheduler:
        _scheduler.shutdown(wait=False)


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    docs_url="/docs",
    redoc_url=None,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(jobs_router, prefix="/api/v1")
app.include_router(batches_router, prefix="/api/v1")
app.include_router(media_router, prefix="/api/v1")
app.include_router(admin_router, prefix="/api/v1")
app.include_router(feedback_router, prefix="/api/v1")
app.include_router(ws_router, prefix="/api/v1")


@app.get("/health", tags=["Health"])
def health_check() -> dict:
    return {"status": "ok", "project": settings.PROJECT_NAME, "version": settings.VERSION}


@app.get("/", tags=["Root"])
def root() -> dict:
    return {"message": settings.PROJECT_NAME, "docs": "/docs", "health": "/health"}
