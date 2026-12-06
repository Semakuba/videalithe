"""Tests unitaires pour l'analyse de mouvement."""
import asyncio
from pathlib import Path

import pytest

from app.services.motion_analyzer import _analyze_motion

FIXTURE_VIDEO = Path(__file__).parent / "fixtures" / "sample_video.mp4"


@pytest.mark.asyncio
async def test_analyze_motion() -> None:
    """Test unitaire : détecter les segments de mouvement sur une vidéo locale."""
    if not FIXTURE_VIDEO.exists():
        pytest.skip("Fixture sample_video.mp4 non disponible")

    result = await asyncio.to_thread(_analyze_motion, str(FIXTURE_VIDEO))

    assert "motion_segments" in result
    assert "dominant_easing" in result
    assert isinstance(result["motion_segments"], list)
    assert result["dominant_easing"] in (
        "linear", "ease-in", "ease-out", "ease-in-out", "unknown"
    )

    for seg in result["motion_segments"]:
        assert "start" in seg
        assert "end" in seg
        assert "motion_type" in seg
        assert "magnitude" in seg
        assert "confidence" in seg
        assert seg["end"] >= seg["start"]
        assert seg["motion_type"] in (
            "linear", "ease-in", "ease-out", "ease-in-out", "cut", "fade"
        )
        assert 0.0 <= seg["confidence"] <= 1.0
