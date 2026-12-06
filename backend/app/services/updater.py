import importlib.metadata
import logging
import subprocess
import sys

import httpx

logger = logging.getLogger(__name__)


def get_installed_version() -> str | None:
    """Retourner la version installée de yt-dlp, ou None si absente."""
    try:
        return importlib.metadata.version("yt-dlp")
    except importlib.metadata.PackageNotFoundError:
        return None


def get_latest_version() -> str | None:
    """Interroger PyPI pour connaître la dernière version de yt-dlp."""
    try:
        with httpx.Client(timeout=10.0) as client:
            r = client.get("https://pypi.org/pypi/yt-dlp/json")
            r.raise_for_status()
            return r.json()["info"]["version"]
    except Exception as exc:
        logger.warning(f"Impossible de joindre PyPI pour vérifier yt-dlp : {exc}")
        return None


def update_ytdlp() -> dict:
    """Mettre à jour yt-dlp si une version plus récente existe sur PyPI.

    Retourne un dict avec les clés :
    - updated: bool
    - reason: str (si non mis à jour)
    - from: str (ancienne version)
    - to: str (nouvelle version)
    """
    installed = get_installed_version()
    latest = get_latest_version()

    if latest is None:
        return {"updated": False, "reason": "PyPI unreachable"}

    if installed == latest:
        return {"updated": False, "reason": "already_latest", "version": installed}

    logger.info(f"Mise à jour yt-dlp : {installed} → {latest}")
    result = subprocess.run(
        [sys.executable, "-m", "pip", "install", "--upgrade", "yt-dlp[curl-cffi]"],
        capture_output=True,
        text=True,
        timeout=120,
        check=False,
    )
    if result.returncode != 0:
        logger.error(f"Échec pip upgrade yt-dlp : {result.stderr[:500]}")

    new_version = get_installed_version()
    return {"updated": new_version != installed, "from": installed, "to": new_version}


def run_weekly_update() -> None:
    """Wrapper synchrone pour APScheduler BackgroundScheduler (thread OS).

    NE PAS rendre async — BackgroundScheduler exécute dans un thread, pas dans
    la boucle asyncio.
    """
    logger.info("Vérification hebdomadaire de yt-dlp…")
    result = update_ytdlp()
    if result.get("updated"):
        logger.warning(
            f"yt-dlp mis à jour : {result['from']} → {result['to']}. "
            "Redémarrer uvicorn pour prendre en compte la nouvelle version."
        )
    else:
        logger.info(f"yt-dlp déjà à jour : {result.get('version') or result.get('to')}")
