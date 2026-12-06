"""Service d'analyse vidéo via OpenCV : détection de scènes + palettes."""

import logging
from pathlib import Path

import cv2
import numpy as np

logger = logging.getLogger(__name__)

# Seuils de détection (ajustables)
SCENE_CUT_THRESHOLD = 0.45       # Distance Bhattacharyya pour un cut
MIN_SCENE_DURATION = 1.0          # secondes minimum par scène
SAMPLE_INTERVAL = 0.5             # secondes entre 2 frames analysées
WEBP_QUALITY = 85
KMEANS_CLUSTERS = 5


def _extract_scenes_and_palettes(video_path: str, frames_dir: str) -> dict:
    """Analyser une vidéo : détecter les scènes et extraire les palettes.

    Retourne un dict avec :
    - frames: list[str] (chemins des frames WebP extraites)
    - scenes: list[dict] (une entrée par scène avec palette)
    - scene_count: int
    """
    video_path_obj = Path(video_path)
    frames_dir_obj = Path(frames_dir)
    frames_dir_obj.mkdir(parents=True, exist_ok=True)

    if not video_path_obj.exists():
        raise FileNotFoundError(f"Vidéo introuvable : {video_path}")

    cap = cv2.VideoCapture(str(video_path_obj))
    if not cap.isOpened():
        raise RuntimeError(f"Impossible d'ouvrir la vidéo : {video_path}")

    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    duration = total_frames / fps if fps > 0 else 0.0

    frames_paths: list[str] = []
    scenes: list[dict] = []
    prev_hist = None
    current_scene_start = 0.0
    scene_index = 0
    last_saved_timestamp = -1.0

    frame_step = max(1, int(fps * SAMPLE_INTERVAL))

    for frame_idx in range(0, total_frames, frame_step):
        cap.set(cv2.CAP_PROP_POS_FRAMES, frame_idx)
        ret, frame = cap.read()
        if not ret:
            break

        h, w = frame.shape[:2]
        if w > 854:
            scale = 854 / w
            frame = cv2.resize(frame, (854, int(h * scale)), interpolation=cv2.INTER_AREA)

        timestamp = frame_idx / fps

        # Histogramme HSV pour détection de cut
        hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
        hist = cv2.calcHist([hsv], [0, 1], None, [50, 60], [0, 180, 0, 256])
        cv2.normalize(hist, hist, 0, 1, cv2.NORM_MINMAX)

        is_cut = False
        if prev_hist is not None:
            distance = cv2.compareHist(prev_hist, hist, cv2.HISTCMP_BHATTACHARYYA)
            if distance > SCENE_CUT_THRESHOLD and (timestamp - current_scene_start) > MIN_SCENE_DURATION:
                is_cut = True

        # Décider si on sauvegarde cette frame (nouvelle scène ou première frame)
        should_save = is_cut or last_saved_timestamp < 0

        if should_save:
            if is_cut and prev_hist is not None:
                # Clôturer la scène précédente
                _finalize_scene(
                    cap, scenes, scene_index, current_scene_start, timestamp,
                    frames_dir_obj, fps, total_frames
                )
                scene_index += 1
                current_scene_start = timestamp

            # Sauvegarder la frame représentative
            frame_filename = f"scene_{scene_index:03d}_{int(timestamp * 1000)}.webp"
            frame_path = frames_dir_obj / frame_filename
            cv2.imwrite(str(frame_path), frame, [cv2.IMWRITE_WEBP_QUALITY, WEBP_QUALITY])
            frames_paths.append(str(frame_path))
            last_saved_timestamp = timestamp

        prev_hist = hist

    # Clôturer la dernière scène
    if current_scene_start < duration:
        _finalize_scene(
            cap, scenes, scene_index, current_scene_start, duration,
            frames_dir_obj, fps, total_frames
        )

    cap.release()

    return {
        "frames": frames_paths,
        "scenes": scenes,
        "scene_count": len(scenes),
    }


def _finalize_scene(
    cap: cv2.VideoCapture,
    scenes: list[dict],
    scene_index: int,
    start: float,
    end: float,
    frames_dir: Path,
    fps: float,
    total_frames: int,
) -> None:
    """Calculer la palette d'une scène en échantillonnant plusieurs frames."""
    num_samples = 5
    sample_times = np.linspace(start, end, num_samples)
    all_pixels = []

    for t in sample_times:
        frame_num = int(t * fps)
        if frame_num >= total_frames:
            continue
        cap.set(cv2.CAP_PROP_POS_FRAMES, frame_num)
        ret, frame = cap.read()
        if not ret:
            continue
        # Sous-échantillonner pour la vitesse (1 pixel sur 10)
        pixels = frame[::10, ::10].reshape(-1, 3)
        all_pixels.append(pixels)

    if not all_pixels:
        return

    pixels_array = np.vstack(all_pixels).astype(np.float32)

    # K-means en CIELAB
    pixels_lab = cv2.cvtColor(
        pixels_array.reshape(-1, 1, 3).astype(np.uint8),
        cv2.COLOR_BGR2LAB,
    ).reshape(-1, 3).astype(np.float32)

    criteria = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 20, 1.0)
    _, _, centers = cv2.kmeans(
        pixels_lab, KMEANS_CLUSTERS, None, criteria, 3, cv2.KMEANS_PP_CENTERS
    )

    # Convertir les centres LAB -> RGB -> HEX (#RRGGBB)
    centers_rgb = cv2.cvtColor(
        centers.reshape(-1, 1, 3).astype(np.uint8),
        cv2.COLOR_LAB2RGB,
    ).reshape(-1, 3)

    hex_colors = [
        f"#{int(r):02X}{int(g):02X}{int(b):02X}"
        for r, g, b in centers_rgb
    ]

    # Sauvegarder la frame représentative
    frame_filename = f"scene_{scene_index:03d}_palette.webp"
    frame_path = frames_dir / frame_filename
    cap.set(cv2.CAP_PROP_POS_FRAMES, int(start * fps))
    ret, rep_frame = cap.read()
    if ret:
        cv2.imwrite(str(frame_path), rep_frame, [cv2.IMWRITE_WEBP_QUALITY, WEBP_QUALITY])
    else:
        frame_path = frames_dir / f"scene_{scene_index:03d}_missing.webp"

    scenes.append({
        "scene_index": scene_index,
        "start": round(start, 3),
        "end": round(end, 3),
        "frame_path": str(frame_path),
        "colors": hex_colors,
    })
