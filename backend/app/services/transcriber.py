"""Service de transcription audio via faster-whisper (CTranslate2)."""
import logging
from pathlib import Path

from faster_whisper import WhisperModel

from app.core.config import settings

logger = logging.getLogger(__name__)

_MODEL_CACHE: dict[str, WhisperModel] = {}


def _get_model() -> WhisperModel:
    """Charger (ou récupérer depuis le cache) le modèle Whisper configuré."""
    cache_key = f"{settings.WHISPER_MODEL}_{settings.WHISPER_DEVICE}_{settings.WHISPER_COMPUTE_TYPE}"
    if cache_key not in _MODEL_CACHE:
        logger.info(f"Chargement du modèle Whisper : {cache_key}")
        _MODEL_CACHE[cache_key] = WhisperModel(
            settings.WHISPER_MODEL,
            device=settings.WHISPER_DEVICE,
            compute_type=settings.WHISPER_COMPUTE_TYPE,
            cpu_threads=settings.WHISPER_THREADS,
        )
        logger.info(f"Modèle Whisper chargé : {cache_key}")
    return _MODEL_CACHE[cache_key]


def transcribe_audio(audio_path: str) -> dict:
    """Transcrire un fichier WAV en segments mot-à-mot."""
    path = Path(audio_path)
    if not path.exists():
        raise FileNotFoundError(f"Fichier audio introuvable : {audio_path}")
    if path.stat().st_size == 0:
        raise ValueError(f"Fichier audio vide : {audio_path}")

    model = _get_model()

    segments_generator, info = model.transcribe(
        str(path),
        word_timestamps=True,
        vad_filter=True,
        beam_size=5,
    )

    transcript = []
    for segment in segments_generator:
        if segment.words is None:
            continue
        for word in segment.words:
            cleaned_word = word.word.strip()
            # FILTRE CRITIQUE : ignorer les tokens vides après strip
            # (espaces isolés, silences résiduels du VAD)
            if not cleaned_word:
                continue
            transcript.append({
                "word": cleaned_word,
                "start": round(word.start, 3),
                "end": round(word.end, 3),
                "probability": round(word.probability, 4),
            })

    return {
        "transcript": transcript,
        "language": info.language,
        "duration": round(info.duration, 3),
    }
