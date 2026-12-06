"""Tests unitaires pour l'analyse vidéo OpenCV."""
import asyncio
from pathlib import Path

import pytest

from app.services.video_analyzer import _extract_scenes_and_palettes

FIXTURE_VIDEO = Path(__file__).parent / "fixtures" / "sample_video.mp4"


@pytest.mark.asyncio
async def test_extract_scenes_and_palettes(tmp_path: Path) -> None:
    """Test unitaire : détecter scènes et palettes sur une vidéo locale."""
    if not FIXTURE_VIDEO.exists():
        pytest.skip("Fixture sample_video.mp4 non disponible")

    frames_dir = tmp_path / "frames"
    result = await asyncio.to_thread(
        _extract_scenes_and_palettes, str(FIXTURE_VIDEO), str(frames_dir)
    )

    assert result["scene_count"] > 0
    assert len(result["scenes"]) == result["scene_count"]
    assert len(result["frames"]) > 0

    for scene in result["scenes"]:
        assert scene["scene_index"] >= 0
        assert scene["start"] >= 0
        assert scene["end"] > scene["start"]
        assert len(scene["colors"]) == 5
        for hex_color in scene["colors"]:
            assert hex_color.startswith("#")
            assert len(hex_color) == 7
        assert Path(scene["frame_path"]).exists()
