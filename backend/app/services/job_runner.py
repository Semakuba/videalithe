import asyncio
from pathlib import Path
import re
from fastapi.encoders import jsonable_encoder
import yt_dlp

from app.core.config import settings
from app.services.llm_synthesizer import synthesize_analysis
from app.services.motion_analyzer import _analyze_motion
from app.services.transcriber import transcribe_audio
from app.services.video_analyzer import _extract_scenes_and_palettes
from app.services.websocket_manager import manager as ws_manager


async def _notify_status(
    job_id: str, status: str, store: dict, lock: asyncio.Lock
) -> None:
    """Notifier les clients WebSocket d'un changement de statut."""
    async with lock:
        if job_id not in store:
            return
        snapshot = dict(store[job_id])
    await ws_manager.broadcast(job_id, {
        "event": "JOB_PROGRESS",
        "job_id": job_id,
        "status": status,
        "payload": jsonable_encoder(snapshot),
    })

# Répertoire de stockage temporaire à la racine du backend
TEMP_DIR = Path(__file__).resolve().parent.parent.parent / "storage" / "temp"
TEMP_DIR.mkdir(parents=True, exist_ok=True)


def _download_video(url: str, output_template: str) -> tuple[str, str]:
    """Télécharger une vidéo de manière synchrone via yt-dlp (exécuté dans un thread dédié)."""
    # Résolution de la cible d'impersonation (convertit la chaîne en ImpersonateTarget si nécessaire pour l'API Python yt-dlp)
    try:
        from yt_dlp.networking.impersonate import ImpersonateTarget
        impersonate_target = ImpersonateTarget.from_str("chrome")
    except Exception:
        impersonate_target = "chrome"

    # Extraction du job_id depuis output_template (supporte template ou job_id brut)
    if "%(ext)s" in output_template:
        job_id = Path(output_template).name.replace(".%(ext)s", "")
    else:
        job_id = output_template

    # Extraction défensive du titre et validation de la durée avant le téléchargement
    info_duration = 0
    try:
        with yt_dlp.YoutubeDL({"quiet": True, "no_warnings": True, "extract_flat": True}) as ydl_meta:
            info = ydl_meta.extract_info(url, download=False)
        raw_title = info.get("title") or ""
        info_duration = info.get("duration") or 0
    except Exception:
        raw_title = ""
    if info_duration > settings.MAX_VIDEO_DURATION_SECONDS:
        raise ValueError(
            f"Vidéo trop longue ({info_duration:.0f}s). La limite est de "
            f"{settings.MAX_VIDEO_DURATION_SECONDS}s (3 min). "
            "Choisissez une vidéo plus courte ou convertissez-la en clip."
        )
    sanitized = re.sub(r'[^a-zA-Z0-9_\- .]', '_', raw_title).strip("._ ")[:80]
    title = sanitized if sanitized else "video"

    outtmpl = f"{TEMP_DIR}/{title}_{job_id}.%(ext)s"

    ydl_opts = {
        # Downscale automatique à 720p max avec fallback gracieux :
        # - bv*[height<=720]+ba : meilleure vidéo ≤720p + meilleur audio
        # - b[height<=720]      : sinon meilleur fichier combiné ≤720p
        # - bv*+ba/b            : sinon fallback meilleur format disponible (quelle que soit la résolution)
        # Le 4K n'apporte rien pour l'analyse IA (palettes et mouvement identiques).
        # Gain : 4-9x plus rapide sur Farnebäck et OpenCV.
        "format": "bv*[height<=720]+ba/b[height<=720]/bv*+ba/b",
        "merge_output_format": "mp4",
        "outtmpl": outtmpl,
        "windowsfilenames": True,
        "quiet": True,
        "no_warnings": True,
        # 1. Usurpation d'empreinte navigateur (requiert curl_cffi installé)
        "impersonate": impersonate_target,
        # 2. Forcer l'API mobile de TikTok (syntaxe en liste pour compatibilité max)
        "extractor_args": {
            "tiktok": {
                "app_info": ["1180"],
            },
            "youtube": {
                "player_client": ["android", "web_safari"],
            },
        },
        "http_headers": {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        },
    }
    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        info = ydl.extract_info(url, download=True)
        filename = ydl.prepare_filename(info)

    # 1. Essayer le chemin exact retourné par prepare_filename
    file_path = Path(filename).resolve()

    # 2. Si absent, essayer explicitement .mp4 (cas normal après fusion)
    if not file_path.exists():
        mp4_candidate = file_path.with_suffix(".mp4")
        if mp4_candidate.exists():
            file_path = mp4_candidate.resolve()
        else:
            # 3. Fallback : glob sur toutes extensions SAUF fichiers temporaires
            stem = file_path.stem
            excluded = {".part", ".ytdl", ".temp", ".tmp"}
            matches = [
                p for p in file_path.parent.glob(f"{stem}.*")
                if p.suffix.lower() not in excluded and p.is_file()
            ]
            if not matches:
                raise FileNotFoundError(
                    f"Aucun fichier vidéo final trouvé pour {stem} dans {file_path.parent}"
                )
            # Prioriser .mp4 dans les matches
            mp4_matches = [p for p in matches if p.suffix.lower() == ".mp4"]
            file_path = (mp4_matches[0] if mp4_matches else matches[0]).resolve()

    # 4. Vérifier que le fichier existe et n'est pas vide
    if not file_path.exists():
        raise FileNotFoundError(f"Fichier introuvable après téléchargement : {file_path}")
    if file_path.stat().st_size == 0:
        raise ValueError(f"Fichier téléchargé vide : {file_path}")

    return str(file_path), title


def _extract_audio(video_path: str, audio_path: str) -> None:
    """Extraire la piste audio d'un MP4 en WAV 16kHz mono 16-bit PCM (format Whisper natif)."""
    import subprocess
    from pathlib import Path
    result = subprocess.run(
        [
            "ffmpeg", "-y",
            "-i", video_path,
            "-vn",
            "-ac", "1",
            "-ar", "16000",
            "-acodec", "pcm_s16le",
            audio_path,
        ],
        capture_output=True,
        text=True,
        timeout=300,
        check=False,
    )
    if result.returncode != 0:
        raise RuntimeError(f"ffmpeg audio extraction failed: {result.stderr[:500]}")
    if not Path(audio_path).exists():
        raise RuntimeError(f"ffmpeg produced no file at {audio_path}")
    if Path(audio_path).stat().st_size == 0:
        raise RuntimeError(f"ffmpeg produced empty audio file at {audio_path}")


def _transcode_480p(input_path: str, output_path: str) -> None:
    """Transcoder une vidéo en 480p H.264 (rapide sur CPU ancien)."""
    import subprocess
    result = subprocess.run(
        [
            "ffmpeg", "-y",
            "-i", input_path,
            "-vf", "scale=-2:480",
            "-c:v", "libx264",
            "-preset", "ultrafast",
            "-crf", "28",
            "-c:a", "aac",
            "-b:a", "96k",
            output_path,
        ],
        capture_output=True,
        text=True,
        timeout=120,
        check=False,
    )
    if result.returncode != 0:
        raise RuntimeError(f"ffmpeg transcode failed: {result.stderr[:500]}")
    if not Path(output_path).exists() or Path(output_path).stat().st_size == 0:
        raise RuntimeError(f"ffmpeg produced empty transcode at {output_path}")


async def run_job(job_id: str, lock: asyncio.Lock, store: dict[str, dict]) -> None:
    """Exécuter l'ingestion vidéo via yt-dlp de façon asynchrone sans bloquer l'Event Loop."""
    async with lock:
        if job_id not in store:
            return
        source = store[job_id].get("source", "url")
        url = store[job_id]["url"]
        file_path_prefilled = store[job_id].get("file_path") if source == "upload" else None

    try:
        if source == "upload" and file_path_prefilled:
            # Skip yt-dlp, utiliser directement le fichier uploadé
            file_path = file_path_prefilled
            raw_name = (store[job_id].get("original_filename") or "upload").rsplit(".", 1)[0]
            title = re.sub(r'[^a-zA-Z0-9_\- .]', '_', raw_name).strip("._ ")[:80] or "upload"
            async with lock:
                if job_id not in store:
                    return
                store[job_id]["title"] = title
        else:
            outtmpl = str(TEMP_DIR / f"{job_id}.%(ext)s")
            async with lock:
                if job_id not in store:
                    return
                store[job_id]["status"] = "DOWNLOADING"
            await _notify_status(job_id, "DOWNLOADING", store, lock)

            # Délégation dans un thread séparé via asyncio.to_thread pour éviter tout gel de l'Event Loop
            file_path, title = await asyncio.to_thread(_download_video, url, outtmpl)

        async with lock:
            if job_id not in store:
                return
            store[job_id]["status"] = "EXTRACTING_AUDIO"
            store[job_id]["file_path"] = file_path
            store[job_id]["title"] = title
        await _notify_status(job_id, "EXTRACTING_AUDIO", store, lock)

        audio_path = str(TEMP_DIR / f"{title}_{job_id}.wav")
        await asyncio.to_thread(_extract_audio, file_path, audio_path)

        async with lock:
            if job_id not in store:
                return
            store[job_id]["status"] = "TRANSCODING"
            store[job_id]["audio_path"] = audio_path
            store[job_id]["audio_url"] = f"/api/v1/jobs/{job_id}/audio"
        await _notify_status(job_id, "TRANSCODING", store, lock)

        transcoded_path = str(TEMP_DIR / f"{title}_{job_id}_480p.mp4")
        await asyncio.to_thread(_transcode_480p, file_path, transcoded_path)

        async with lock:
            if job_id not in store:
                return
            store[job_id]["status"] = "TRANSCRIBING"
        await _notify_status(job_id, "TRANSCRIBING", store, lock)

        transcription_result = await asyncio.to_thread(transcribe_audio, audio_path)

        async with lock:
            if job_id not in store:
                return
            store[job_id]["transcript"] = transcription_result["transcript"]
            store[job_id]["language"] = transcription_result["language"]
            store[job_id]["duration"] = transcription_result["duration"]
            store[job_id]["status"] = "EXTRACTING_FRAMES"
        await _notify_status(job_id, "EXTRACTING_FRAMES", store, lock)

        frames_dir = str(TEMP_DIR / f"{job_id}_frames")
        analysis_result = await asyncio.to_thread(
            _extract_scenes_and_palettes, transcoded_path, frames_dir
        )

        frames = analysis_result["frames"]
        scenes = analysis_result["scenes"]
        for idx, scene in enumerate(scenes):
            scene["thumbnail_url"] = f"/api/v1/jobs/{job_id}/scenes/{idx}/thumbnail"

        async with lock:
            if job_id not in store:
                return
            store[job_id]["status"] = "ANALYZING_MOTION"
            store[job_id]["frames"] = frames
            store[job_id]["frame_urls"] = [
                f"/api/v1/jobs/{job_id}/media/{idx}" for idx in range(len(frames))
            ]
            store[job_id]["scenes"] = scenes
            store[job_id]["scene_count"] = analysis_result["scene_count"]
        await _notify_status(job_id, "ANALYZING_MOTION", store, lock)

        motion_result = await asyncio.to_thread(_analyze_motion, transcoded_path)

        async with lock:
            if job_id not in store:
                return
            store[job_id]["motion_segments"] = motion_result["motion_segments"]
            store[job_id]["dominant_easing"] = motion_result["dominant_easing"]
            store[job_id]["status"] = "SYNTHESIZING"
        await _notify_status(job_id, "SYNTHESIZING", store, lock)

        # Snapshot du store pour la synthèse (évite race condition)
        async with lock:
            if job_id not in store:
                return
            job_snapshot = dict(store[job_id])
            job_options = job_snapshot.get("options") or {}
            frames_per_video = job_options.get(
                "frames_per_video", settings.MAX_FRAMES_FOR_LLM
            )

        synthesis_result = await asyncio.to_thread(
            synthesize_analysis, job_snapshot, frames_per_video
        )

        async with lock:
            if job_id not in store:
                return
            store[job_id]["status"] = "COMPLETED"
            store[job_id]["ai_synthesis"] = synthesis_result["ai_synthesis"]
            store[job_id]["ai_model_used"] = synthesis_result["ai_model_used"]
            store[job_id]["ai_skipped_reason"] = synthesis_result["ai_skipped_reason"]
        await _notify_status(job_id, "COMPLETED", store, lock)
    except Exception as exc:
        async with lock:
            if job_id not in store:
                return
            store[job_id]["status"] = "FAILED"
            store[job_id]["error"] = str(exc)
        await ws_manager.broadcast(job_id, {
            "event": "JOB_FAILED",
            "job_id": job_id,
            "error": str(exc),
        })
        try:
            for f in TEMP_DIR.glob(f"*{job_id}*"):
                try:
                    f.unlink(missing_ok=True)
                except OSError:
                    pass
        except Exception:
            pass
