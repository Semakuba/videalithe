import asyncio

from fastapi import APIRouter

from app.services.updater import update_ytdlp

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.post("/update-ytdlp", summary="Déclencher manuellement la mise à jour de yt-dlp")
async def trigger_update() -> dict:
    """Force une vérification PyPI et met à jour yt-dlp si une version plus récente existe.

    Retourne un JSON indiquant si une mise à jour a été effectuée.
    Note : un redémarrage d'uvicorn est nécessaire pour que yt-dlp recharge ses extracteurs.
    """
    return await asyncio.to_thread(update_ytdlp)
