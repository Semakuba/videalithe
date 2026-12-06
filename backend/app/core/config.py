from pathlib import Path
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Configuration centralisée de la station d'analyse Vidéalithe.

    Toutes les variables peuvent être surchargées via un fichier .env ou des variables d'environnement.
    """

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    # Métadonnées Projet
    PROJECT_NAME: str = "Vidéalithe API"
    VERSION: str = "0.1.0"

    # Environnement & Réseau
    ENVIRONMENT: Literal["development", "production"] = "development"
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    CORS_ORIGINS: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

    # Chemins de Stockage (Hiérarchie racine)
    BASE_DIR: Path = Path(__file__).resolve().parent.parent.parent
    STORAGE_DIR: Path = BASE_DIR / "storage"
    TEMP_DIR: Path = STORAGE_DIR / "temp"
    CACHE_DIR: Path = STORAGE_DIR / "cache"
    EXPORTS_DIR: Path = STORAGE_DIR / "exports"

    # Moteur Whisper (Inférence CTranslate2)
    WHISPER_MODEL: str = "base"  # 2x plus rapide que small sur CPU 2 cœurs
    WHISPER_DEVICE: Literal["auto", "cuda", "cpu"] = "auto"
    WHISPER_COMPUTE_TYPE: Literal["auto", "int8", "float16", "float32"] = "int8"
    WHISPER_THREADS: int = 4

    # Moteur Synthèse Multimodale Gemini (SDK google-genai v3.3.0+)
    # Note : L'ancien SDK google-generativeai est officiellement déprécié depuis nov 2025.
    GEMINI_API_KEY: str = ""
    # Vérifier la disponibilité de ce modèle au démarrage du serveur (logger un warning si absent)
    GEMINI_MODEL: str = "gemini-3.5-flash-lite"  # Modèle recommandé (rapide, tier gratuit)
    GEMINI_MODEL_FALLBACK: str = "gemini-3.5-flash"  # Modèle de repli résilient en cas d'indisponibilité ou quota épuisé
    GEMINI_API_VERSION: str = "v1"           # SDK v3.0.0+ utilise l'API standardisée v1
    MAX_FRAMES_FOR_LLM: int = 12           # Sélection optimale de 12 frames représentatives max
    ENABLE_LLM_SYNTHESIS: bool = True      # Contournement gracieux sur False si aucune clé n'est fournie

    # Quotas & Sécurité
    MAX_VIDEO_DURATION_SECONDS: int = 180   # 3 min (protection CPU 2 cœurs)
    SUBPROCESS_TIMEOUT_SECONDS: int = 300   # 5 minutes max par commande subprocess (ffmpeg, etc.)
    MAX_UPLOAD_SIZE_MB: int = 500
    ALLOWED_VIDEO_EXTENSIONS: list[str] = [".mp4", ".mov", ".webm", ".mkv", ".avi"]


settings = Settings()
