"""Tests unitaires pour le service de transcription faster-whisper."""
import asyncio
from pathlib import Path

import pytest

from app.services.transcriber import transcribe_audio

FIXTURE_WAV = Path(__file__).parent / "fixtures" / "sample_speech.wav"


@pytest.mark.asyncio
async def test_transcribe_local_file() -> None:
    """Test unitaire : Whisper transcrit un fichier WAV local connu."""
    result = await asyncio.to_thread(transcribe_audio, str(FIXTURE_WAV))

    assert result["transcript"] is not None
    assert len(result["transcript"]) > 0, "Whisper doit détecter des mots dans le WAV de test"
    assert result["language"] == "fr", f"Langue détectée : {result['language']} (attendu : fr)"
    assert result["duration"] > 5.0, "Le WAV doit faire au moins 5 secondes"

    full_text = " ".join(seg["word"] for seg in result["transcript"])
    print(f"\n[test_transcribe_local_file] Transcript : {full_text}")
    assert "Vidéalithe" in full_text or "vidéo" in full_text.lower(), (
        f"Texte attendu non détecté : {full_text}"
    )

    # Vérifier structure d'un segment
    seg = result["transcript"][0]
    assert seg["word"] != ""
    assert seg["end"] >= seg["start"]
    assert 0.0 <= seg["probability"] <= 1.0
