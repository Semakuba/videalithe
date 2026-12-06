"""Tests unitaires pour la synthèse Gemini."""
import asyncio
from unittest.mock import MagicMock, patch

import pytest

from app.services.llm_synthesizer import synthesize_analysis


def _make_job_data() -> dict:
    return {
        "duration": 10.5,
        "language": "fr",
        "scene_count": 3,
        "dominant_easing": "ease-out",
        "transcript": [
            {"word": f"mot{i}", "start": i * 0.5, "end": i * 0.5 + 0.4, "probability": 0.9}
            for i in range(30)
        ],
        "scenes": [
            {"scene_index": 0, "start": 0.0, "end": 4.0, "frame_path": "x", "colors": ["#111111", "#222222", "#333333", "#444444", "#555555"]},
            {"scene_index": 1, "start": 4.0, "end": 8.0, "frame_path": "x", "colors": ["#AAAAAA", "#BBBBBB", "#CCCCCC", "#DDDDDD", "#EEEEEE"]},
            {"scene_index": 2, "start": 8.0, "end": 10.5, "frame_path": "x", "colors": ["#FF0000", "#00FF00", "#0000FF", "#FFFF00", "#FF00FF"]},
        ],
        "motion_segments": [
            {"start": 0.1, "end": 0.2, "motion_type": "fade", "magnitude": 1.5, "confidence": 0.6},
            {"start": 3.5, "end": 4.0, "motion_type": "ease-out", "magnitude": 0.3, "confidence": 0.75},
            {"start": 6.0, "end": 9.5, "motion_type": "ease-in", "magnitude": 0.8, "confidence": 0.75},
        ],
        "frames": [],
    }


def test_synthesis_skipped_without_api_key() -> None:
    """Sans clé API, la synthèse doit être skippée proprement."""
    with patch("app.services.llm_synthesizer.settings") as mock_settings:
        mock_settings.GEMINI_API_KEY = ""
        mock_settings.ENABLE_LLM_SYNTHESIS = True
        result = synthesize_analysis(_make_job_data())
        assert result["ai_synthesis"] is None
        assert result["ai_model_used"] is None
        assert "GEMINI_API_KEY" in result["ai_skipped_reason"]


def test_synthesis_skipped_when_disabled() -> None:
    """Si ENABLE_LLM_SYNTHESIS=false, la synthèse doit être skippée."""
    with patch("app.services.llm_synthesizer.settings") as mock_settings:
        mock_settings.GEMINI_API_KEY = "fake_key"
        mock_settings.ENABLE_LLM_SYNTHESIS = False
        result = synthesize_analysis(_make_job_data())
        assert result["ai_synthesis"] is None
        assert "ENABLE_LLM_SYNTHESIS" in result["ai_skipped_reason"]


@pytest.mark.asyncio
async def test_synthesis_mocked_success() -> None:
    """Avec un mock de Gemini qui répond, la synthèse doit fonctionner."""
    with patch("app.services.llm_synthesizer.settings") as mock_settings, \
         patch("app.services.llm_synthesizer.genai.Client") as mock_client_class:
        mock_settings.GEMINI_API_KEY = "fake_key"
        mock_settings.ENABLE_LLM_SYNTHESIS = True
        mock_settings.GEMINI_MODEL = "gemini-4-hydrogen"
        mock_settings.GEMINI_MODEL_FALLBACK = "gemini-2.5-flash"

        mock_response = MagicMock()
        mock_response.text = "HOOK : ouverture sur un ciel bleu. STYLE : palette pastel. RYTHME : lent. MOUVEMENT : ease-out."

        mock_client = MagicMock()
        mock_client.models.generate_content.return_value = mock_response
        mock_client_class.return_value = mock_client

        result = await asyncio.to_thread(synthesize_analysis, _make_job_data())

        assert result["ai_synthesis"] is not None
        assert "HOOK" in result["ai_synthesis"]
        assert result["ai_model_used"] == "gemini-4-hydrogen"
        assert result["ai_skipped_reason"] is None


def test_load_frames_downscales_wide_image(tmp_path) -> None:
    """Une image > 480px doit être redimensionnée à 480px de large avant envoi."""
    import cv2
    import numpy as np
    from app.services.llm_synthesizer import _load_frames_as_parts

    wide_img = np.zeros((1080, 1920, 3), dtype=np.uint8)
    frame_file = tmp_path / "wide.webp"
    cv2.imwrite(str(frame_file), wide_img)

    parts = _load_frames_as_parts([str(frame_file)], max_width=480)
    assert len(parts) == 1
    decoded = cv2.imdecode(np.frombuffer(parts[0].inline_data.data, dtype=np.uint8), cv2.IMREAD_COLOR)
    assert decoded.shape[1] == 480
    assert decoded.shape[0] == 270
