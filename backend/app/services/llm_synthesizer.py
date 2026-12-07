"""Service de synthèse IA multimodale via Gemini (SDK google-genai v3+)."""

import logging
from pathlib import Path

import cv2
from google import genai
from google.genai import types

from app.core.config import settings

logger = logging.getLogger(__name__)


def _select_key_frames(frames: list[str], max_frames: int = 12) -> list[str]:
    """Sélectionner jusqu'à max_frames uniformément réparties sur toute la vidéo."""
    if max_frames <= 0:
        return []
    if len(frames) <= max_frames:
        return frames
    step = len(frames) / max_frames
    indices = [int(i * step) for i in range(max_frames)]
    return [frames[i] for i in indices if i < len(frames)]


def _summarize_transcript(transcript: list[dict]) -> str:
    """Résumer le transcript (premiers + derniers mots, pas tout)."""
    if not transcript:
        return "(transcription vide)"
    words: list[str] = [str(seg["word"]) for seg in transcript]
    total = len(words)
    if total <= 20:
        return " ".join(words)
    first_10 = " ".join(words[:10])
    last_10 = " ".join(words[-10:])
    return f"[{total} mots au total] Début : '{first_10}...' | Fin : '...{last_10}'"


def _select_top_scenes(scenes: list[dict], max_scenes: int = 3) -> list[dict]:
    """Sélectionner les 3 scènes les plus longues."""
    if not scenes:
        return []
    sorted_scenes = sorted(scenes, key=lambda s: s["end"] - s["start"], reverse=True)
    return sorted_scenes[:max_scenes]


def _select_top_motion(motion_segments: list[dict], max_segments: int = 3) -> list[dict]:
    """Sélectionner les 3 segments de mouvement de plus haute magnitude."""
    if not motion_segments:
        return []
    sorted_motion = sorted(motion_segments, key=lambda m: m["magnitude"], reverse=True)
    return sorted_motion[:max_segments]


def _build_prompt(job_data: dict, frame_count: int = 0) -> str:
    """Construire le prompt Gemini exhaustif en 6 sections."""
    transcript_summary = _summarize_transcript(job_data.get("transcript") or [])
    duration = job_data.get("duration") or 0
    language = job_data.get("language") or "inconnue"
    scene_count = job_data.get("scene_count") or 0
    dominant_easing = job_data.get("dominant_easing") or "inconnu"

    return f"""Tu es un expert senior en motion design, direction artistique et analyse de vidéos virales (TikTok, Reels, Shorts, YouTube).

Analyse cette vidéo et produis une synthèse créative EXHAUSTIVE en français (8-12 phrases, pas moins). Structure ta réponse en 6 sections :

1. HOOK (0-3 secondes)
Qu'est-ce qui capte l'attention ? Décris précisément les éléments visuels (texte, forme, mouvement, couleur dominante).

2. PALETTE & AMBIANCE CHROMATIQUE
Décris la palette dominante (couleurs principales), l'ambiance (chaleureuse, froide, contrastée), et la cohérence chromatique entre les scènes. Mentionne les codes HEX si tu peux les déduire visuellement.

3. RYTHME DE MONTAGE
Le montage est-il lent, moyen ou rapide ? Donne une estimation (ex: "environ 15 coupes par minute"). Décris les transitions visibles (cut franc, fondu, balayage, zoom).

4. MOUVEMENT & ANIMATION
Décris les techniques d'animation visibles : easing (linear/ease-in/ease-out), type de mouvement (translation, scale, rotation, morphing), durée des animations (rapide/lente), synchronisation avec l'audio.

5. STYLE VISUEL & TECHNIQUES
Décris le style global (minimaliste, chargé, géométrique, organique), les techniques de composition (règle des tiers, centrage, diagonales), l'utilisation de l'espace (dense, aéré), et les éventuels effets visuels (glow, ombre, blur, texture).

6. COHÉRENCE & POINTS FORTS
Qu'est-ce qui rend cette vidéo efficace ? Quels sont les points forts créatifs ? Y a-t-il des incohérences ou des faiblesses ?

DONNÉES EXTRAITES :
- Durée : {duration:.1f}s
- Langue : {language}
- Nombre de scènes détectées : {scene_count}
- Easing dominant : {dominant_easing}

TRANSCRIPTION (résumé) :
{transcript_summary}

FRAMES CLÉS : {frame_count} images réparties sur la vidéo (voir images jointes)

Réponds en français, sans préambule, sans introduction. Directement les 6 sections structurées. Sois précis et exhaustif. Ne tronque pas.
"""


def _load_frames_as_parts(frames_paths: list[str], max_width: int = 480) -> list:
    """Charger les frames sélectionnées et les downscaler à max_width px si nécessaire."""
    parts = []
    for path_str in frames_paths:
        path = Path(path_str)
        if not path.exists():
            logger.warning(f"Frame introuvable : {path}")
            continue
        try:
            img = cv2.imread(str(path))
            if img is None:
                with open(path, "rb") as f:
                    frame_bytes = f.read()
            else:
                height, width = img.shape[:2]
                if width > max_width:
                    new_height = max(1, int(height * (max_width / width)))
                    img = cv2.resize(img, (max_width, new_height), interpolation=cv2.INTER_AREA)
                ok, encoded = cv2.imencode(".webp", img, [cv2.IMWRITE_WEBP_QUALITY, 80])
                if not ok:
                    continue
                frame_bytes = encoded.tobytes()
            parts.append(
                types.Part.from_bytes(data=frame_bytes, mime_type="image/webp")
            )
        except Exception as exc:
            logger.warning(f"Erreur lecture frame {path} : {exc}")
    return parts


def synthesize_analysis(job_data: dict, max_frames: int = 12) -> dict:
    """Générer une synthèse IA multimodale avec Gemini.

    Retourne un dict avec :
    - ai_synthesis: str | None
    - ai_model_used: str | None
    - ai_skipped_reason: str | None
    """
    # Cas 1 : clé API absente
    if not settings.GEMINI_API_KEY:
        return {
            "ai_synthesis": None,
            "ai_model_used": None,
            "ai_skipped_reason": "GEMINI_API_KEY non configurée",
        }

    # Cas 2 : synthèse désactivée
    if not settings.ENABLE_LLM_SYNTHESIS:
        return {
            "ai_synthesis": None,
            "ai_model_used": None,
            "ai_skipped_reason": "ENABLE_LLM_SYNTHESIS=false",
        }

    try:
        client = genai.Client(api_key=settings.GEMINI_API_KEY)

        # Préparer les frames et le prompt
        effective_max_frames = max(3, min(50, int(max_frames)))
        key_frames = _select_key_frames(
            job_data.get("frames") or [], max_frames=effective_max_frames
        )
        logger.info(
            f"Synthèse Gemini : {len(key_frames)}/{len(job_data.get('frames') or [])} frames sélectionnées (max_frames={effective_max_frames})"
        )
        frame_parts = _load_frames_as_parts(key_frames)
        prompt_text = _build_prompt(job_data, frame_count=len(frame_parts))

        contents = [prompt_text, *frame_parts]

        # Essayer le modèle principal, puis le fallback
        models_to_try = [settings.GEMINI_MODEL]
        if settings.GEMINI_MODEL_FALLBACK and settings.GEMINI_MODEL_FALLBACK != settings.GEMINI_MODEL:
            models_to_try.append(settings.GEMINI_MODEL_FALLBACK)

        last_error = None
        for model_name in models_to_try:
            try:
                logger.info(f"Appel Gemini avec modèle : {model_name}")
                response = client.models.generate_content(
                    model=model_name,
                    contents=contents,
                )
                synthesis = response.text.strip() if response.text else None
                if not synthesis:
                    raise ValueError("Réponse Gemini vide")
                return {
                    "ai_synthesis": synthesis,
                    "ai_model_used": model_name,
                    "ai_skipped_reason": None,
                }
            except Exception as exc:
                logger.warning(f"Échec modèle {model_name} : {exc}")
                last_error = str(exc)
                continue

        # Tous les modèles ont échoué
        return {
            "ai_synthesis": None,
            "ai_model_used": None,
            "ai_skipped_reason": f"Tous les modèles ont échoué : {last_error}",
        }

    except Exception as exc:
        logger.error(f"Erreur synthèse Gemini : {exc}")
        return {
            "ai_synthesis": None,
            "ai_model_used": None,
            "ai_skipped_reason": f"Erreur : {exc}",
        }
