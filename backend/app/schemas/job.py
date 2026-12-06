import ipaddress
from datetime import datetime
from pydantic import BaseModel, HttpUrl, field_validator

SUPPORTED_DOMAINS: set[str] = {
    "tiktok.com",
    "youtube.com",
    "youtu.be",
    "instagram.com",
    "facebook.com",
    "twitter.com",
    "x.com",
}

BLOCKED_HOSTNAMES: set[str] = {
    "localhost",
    "0.0.0.0",
    "127.0.0.1",
    "169.254.169.254",
}


class JobCreate(BaseModel):
    """Schéma de création d'un job d'ingestion vidéo."""
    url: HttpUrl

    @field_validator("url")
    @classmethod
    def validate_url(cls, v: HttpUrl) -> HttpUrl:
        raw_host = (v.host or "").lower()
        if not raw_host:
            raise ValueError("URL sans hôte valide.")

        # Strip des crochets pour les adresses IPv6 (ex: "[::1]" -> "::1")
        host = raw_host.strip("[]")

        try:
            ip = ipaddress.ip_address(host)
        except ValueError:
            ip = None

        if ip is not None:
            if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved or ip.is_unspecified:
                raise ValueError("Accès aux adresses IP privées interdit (protection SSRF).")
            raise ValueError(f"Accès direct par adresse IP interdit : '{host}'. Utilisez un domaine supporté.")
        else:
            # Protection SSRF sur les noms d'hôtes locaux
            if host in BLOCKED_HOSTNAMES or host.endswith(".local") or host.endswith(".internal"):
                raise ValueError("Accès aux adresses locales et privées interdit (protection SSRF).")

            # Validation stricte des domaines autorisés
            is_supported = any(host == d or host.endswith("." + d) for d in SUPPORTED_DOMAINS)
            if not is_supported:
                domains_list = ", ".join(sorted(SUPPORTED_DOMAINS))
                raise ValueError(f"Domaine '{host}' non supporté. Domaines acceptés : {domains_list}.")

        return v


class TranscriptSegment(BaseModel):
    """Segment de transcription avec timestamps au niveau du mot."""
    word: str
    start: float
    end: float
    probability: float


class ScenePalette(BaseModel):
    """Palette chromatique dominante d'une scène."""
    scene_index: int
    start: float              # secondes
    end: float                # secondes
    frame_path: str           # chemin de la frame représentative (WebP)
    thumbnail_url: str | None = None
    colors: list[str]         # 5 codes HEX (ex: ["#0C0D14", "#F0F2F5", ...])


class MotionSegment(BaseModel):
    """Segment de mouvement détecté (transition ou animation)."""
    start: float
    end: float
    motion_type: str        # "linear", "ease-in", "ease-out", "ease-in-out", "cut", "fade"
    magnitude: float
    confidence: float


class JobResponse(BaseModel):
    """Schéma de réponse immédiate lors de l'enregistrement d'un job."""
    job_id: str
    status: str
    url: str
    source: str = "url"                    # "url" ou "upload"
    original_filename: str | None = None   # nom du fichier uploadé (null si URL)
    created_at: datetime
    title: str | None = None
    file_path: str | None = None
    audio_path: str | None = None
    audio_url: str | None = None
    transcript: list[TranscriptSegment] | None = None
    language: str | None = None
    duration: float | None = None
    frames: list[str] | None = None              # chemins des frames WebP
    frame_urls: list[str] | None = None          # URLs HTTP des frames WebP
    scenes: list[ScenePalette] | None = None     # palettes par scène
    scene_count: int | None = None
    motion_segments: list[MotionSegment] | None = None
    dominant_easing: str | None = None
    ai_synthesis: str | None = None         # texte généré par Gemini
    ai_model_used: str | None = None         # modèle effectivement utilisé (peut être le fallback)
    ai_skipped_reason: str | None = None     # raison si la synthèse a été skip (pas de clé, quota, etc.)
    error: str | None = None
