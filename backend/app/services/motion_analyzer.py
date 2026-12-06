"""Service d'analyse de mouvement via Farnebäck optical flow."""

import logging
from collections import Counter

import cv2
import numpy as np

logger = logging.getLogger(__name__)

FARNEBACK_PARAMS = {
    "pyr_scale": 0.5,
    "levels": 3,
    "winsize": 15,
    "iterations": 3,
    "poly_n": 5,
    "poly_sigma": 1.2,
    "flags": 0,
}

MOTION_THRESHOLD = 0.5
FADE_THRESHOLD = 0.15
CUT_MAGNITUDE = 20.0
EASING_WINDOW_FRAMES = 5


def _get_frame_skip(duration_seconds: float, fps: float = 30.0) -> int:
    """Frame skip adaptatif selon la durée et le FPS de la vidéo."""
    if duration_seconds < 60:
        base = 2
    elif duration_seconds < 180:
        base = 4
    elif duration_seconds < 600:
        base = 8
    else:
        base = 15
    if fps >= 50:
        base *= 2
    return base


def _downscale_for_flow(frame: np.ndarray, max_width: int = 480) -> np.ndarray:
    """Downscale à 480px de large max (~3.2x moins de pixels que 854x480 pour Farnebäck)."""
    h, w = frame.shape[:2]
    if w > max_width:
        scale = max_width / w
        return cv2.resize(frame, (max_width, max(1, int(h * scale))), interpolation=cv2.INTER_AREA)
    return frame


def _estimate_fps(timestamps: list[float], fallback: float = 30.0) -> float:
    """Estimer les fps depuis les timestamps. Garde-fou contre delta <= 0."""
    if len(timestamps) < 2:
        return fallback
    delta = timestamps[-1] - timestamps[0]
    if delta <= 0.001:
        return fallback
    return (len(timestamps) - 1) / delta


def _analyze_motion(video_path: str) -> dict:
    """Analyser une vidéo et détecter les segments de mouvement."""
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        raise RuntimeError(f"Impossible d'ouvrir la vidéo : {video_path}")

    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    frame_count = cap.get(cv2.CAP_PROP_FRAME_COUNT)
    duration = frame_count / fps if fps > 0 and frame_count > 0 else 0.0
    frame_skip = _get_frame_skip(duration, fps)

    ret, prev_frame = cap.read()
    if not ret:
        cap.release()
        return {"motion_segments": [], "dominant_easing": "unknown"}

    prev_frame = _downscale_for_flow(prev_frame)
    prev_gray = cv2.cvtColor(prev_frame, cv2.COLOR_BGR2GRAY)
    frame_magnitudes: list[float] = []
    frame_timestamps: list[float] = []

    # LECTURE SÉQUENTIELLE — pas de cap.set() dans la boucle
    frame_idx = 1
    while True:
        ret, frame = cap.read()
        if not ret:
            break

        if frame_idx % frame_skip == 0:
            frame = _downscale_for_flow(frame)
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            flow = cv2.calcOpticalFlowFarneback(
                prev_gray, gray, None, **FARNEBACK_PARAMS
            )
            mag, _ = cv2.cartToPolar(flow[..., 0], flow[..., 1])
            frame_magnitudes.append(float(np.mean(mag)))
            frame_timestamps.append(frame_idx / fps)
            prev_gray = gray

        frame_idx += 1

    cap.release()

    segments = _classify_segments(frame_magnitudes, frame_timestamps, fps)

    easings = [s["motion_type"] for s in segments if s["motion_type"] not in ("cut", "fade")]
    dominant = Counter(easings).most_common(1)[0][0] if easings else "linear"

    return {"motion_segments": segments, "dominant_easing": dominant}


def _classify_segments(
    magnitudes: list[float], timestamps: list[float], fps: float
) -> list[dict]:
    """Classifier les magnitudes en segments (cut, fade, easing)."""
    if len(magnitudes) < EASING_WINDOW_FRAMES:
        return []

    segments: list[dict] = []
    current: dict | None = None
    frame_duration = 1.0 / fps if fps > 0 else 1.0 / 30.0

    for i, (mag, ts) in enumerate(zip(magnitudes, timestamps)):
        is_cut = mag > CUT_MAGNITUDE and (i == 0 or magnitudes[i - 1] < CUT_MAGNITUDE * 0.5)

        if is_cut:
            if current:
                _finalize_segment(current, segments)
                current = None
            segments.append({
                "start": round(ts, 3),
                "end": round(ts + frame_duration, 3),
                "motion_type": "cut",
                "magnitude": round(mag, 2),
                "confidence": 0.9,
            })
            continue

        is_fade = FADE_THRESHOLD < mag < MOTION_THRESHOLD
        is_motion = mag > MOTION_THRESHOLD

        if is_motion or is_fade:
            if current is None:
                current = {
                    "start": round(ts, 3),
                    "end": round(ts, 3),
                    "motion_type": "unknown",
                    "magnitude": round(mag, 2),
                    "magnitudes": [mag],
                }
            else:
                current["end"] = round(ts, 3)
                current["magnitudes"].append(mag)
                current["magnitude"] = round(float(np.mean(current["magnitudes"])), 2)
        else:
            if current:
                _finalize_segment(current, segments)
                current = None

    if current:
        _finalize_segment(current, segments)

    return segments


def _finalize_segment(segment: dict, segments: list[dict]) -> None:
    """Clôturer un segment en le classifiant."""
    mags = segment.pop("magnitudes")
    if len(mags) < 3:
        segment["motion_type"] = "fade"
        segment["confidence"] = 0.6
    else:
        motion_type, confidence = _classify_easing(mags)
        segment["motion_type"] = motion_type
        segment["confidence"] = confidence
    segments.append(segment)


def _classify_easing(magnitudes: list[float]) -> tuple[str, float]:
    """Classifie la courbe d'easing d'une séquence de magnitudes."""
    if len(magnitudes) < 3:
        return ("linear", 0.5)

    arr = np.array(magnitudes)
    mid = len(arr) // 2
    first_half_mean = float(np.mean(arr[:mid]))
    second_half_mean = float(np.mean(arr[mid:]))
    threshold = 0.2 * float(np.mean(arr))

    if second_half_mean - first_half_mean > threshold:
        return ("ease-in", 0.75)
    if first_half_mean - second_half_mean > threshold:
        return ("ease-out", 0.75)
    if abs(first_half_mean - second_half_mean) < threshold * 0.5:
        return ("linear", 0.8)
    return ("ease-in-out", 0.7)
