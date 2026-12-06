"""Fixtures pytest partagées pour les tests Vidéalithe."""
import pytest
from httpx import ASGITransport, AsyncClient

from app.main import app


@pytest.fixture
async def client() -> AsyncClient:
    """Client HTTP async pointant sur l'application FastAPI en mémoire."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


@pytest.fixture
def sample_tiktok_url() -> str:
    """URL TikTok publique valide utilisée dans les tests d'ingestion."""
    return "https://www.tiktok.com/@scout2015/video/6718335390845095173"


@pytest.fixture
def sample_youtube_url() -> str:
    """URL YouTube publique valide utilisée dans les tests d'ingestion."""
    return "https://www.youtube.com/watch?v=aqz-KE-bpKQ"


@pytest.fixture(autouse=True)
def _use_tiny_whisper(monkeypatch):
    """Force le modèle tiny + CPU + int8 pour accélérer les tests."""
    from app.core.config import settings
    monkeypatch.setattr(settings, "WHISPER_MODEL", "tiny")
    monkeypatch.setattr(settings, "WHISPER_COMPUTE_TYPE", "int8")
    monkeypatch.setattr(settings, "WHISPER_DEVICE", "cpu")
    # Vider le cache pour forcer le rechargement avec le nouveau modèle
    from app.services import transcriber
    transcriber._MODEL_CACHE.clear()
