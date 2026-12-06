# Vidéalithe

> Analyse automatisée de vidéos courtes : transcription audio, frames clés, palettes chromatiques, techniques d'animation. Pour créateurs et motion designers.

[![Python 3.12](https://img.shields.io/badge/python-3.12-blue.svg)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688.svg)](https://fastapi.tiangolo.com/)
[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL_3.0-blue.svg)](LICENSE)
[![Status: Alpha](https://img.shields.io/badge/status-alpha-orange.svg)](#)

## ⚠️ Statut du projet

Vidéalithe est en **développement actif (alpha)**. La version actuelle (0.1.0) implémente uniquement le **pipeline d'ingestion** : téléchargement de vidéos et (bientôt) extraction audio. Les fonctionnalités d'analyse (transcription Whisper, extraction de frames, palettes, synthèse IA) sont **prévues** mais **pas encore implémentées**. Ne pas utiliser en production.

## Le problème résolu

Analyser une vidéo TikTok, un Reel ou un Short demande aujourd'hui de la visionner image par image, de relever manuellement les codes couleur, d'isoler les courbes d'accélération et de transcrire l'audio à la main. C'est un processus fastidieux, imprécis et chronophage que Vidéalithe automatise de bout en bout pour les créateurs et motion designers.

## Ce qui fonctionne aujourd'hui (v0.1.0)

- ✅ **Validation d'URL Pydantic** avec protection SSRF (blocage IP privées, localhost, IPv6 loopback, bypass userinfo `@`, sous-domaines trompeurs)
- ✅ **Endpoint d'ingestion** `POST /api/v1/jobs` avec retour 202 Accepted
- ✅ **Job runner asynchrone** (asyncio.to_thread, asyncio.Lock, anti-GC via _BACKGROUND_TASKS)
- ✅ **Téléchargement yt-dlp** avec bypass anti-bot (`curl_cffi` + `impersonate: chrome` + `extractor_args` TikTok `app_info: ["1180"]`) — fonctionne sur YouTube et TikTok sans cookies
- ✅ **Noms de fichiers intelligents** : `<titre_sanitisé>_<uuid>.mp4` (Windows-safe, fallback "video")
- ✅ **Auto-update yt-dlp** : vérification au démarrage, planification hebdomadaire (APScheduler BackgroundScheduler), endpoint manuel `POST /api/v1/admin/update-ytdlp`
- ✅ **Nettoyage automatique** des fichiers résiduels en cas d'échec
- ✅ **Health check** : `GET /health` et `GET /`

## Ce qui est prévu (roadmap)

- 🚧 **Extraction audio WAV 16kHz mono** (prochaine brique, en cours)
- 📋 **Transcription Whisper** (faster-whisper, timestamps mot-à-mot)
- 📋 **Extraction frames + palettes** (OpenCV, k-means CIELAB)
- 📋 **Détection de mouvements** (Farnebäck optical flow, courbes d'easing)
- 📋 **Synthèse IA** (Gemini, analyse multimodale frames + texte)
- 📋 **WebSocket progression temps réel**
- 📋 **Frontend React** (timeline motion design, transcript viewer)
- 📋 **Export EDL / DaVinci / Premiere**

## Prérequis

- **Python 3.12.x** (⚠️ PAS 3.13 : `numpy<2.0` n'a pas de wheel cp313 ; PAS 3.12.8 : certificat Windows révoqué par la Python Software Foundation en août 2025)
- **FFmpeg 6.0+** installé et accessible dans le PATH (nécessaire pour yt-dlp et l'extraction audio)
- **Git** (pour cloner le repo)

## Installation

```bash
git clone <repo-url> videalithe
cd videalithe/backend

# Créer et activer le venv
python -m venv .venv
# Windows PowerShell :
.venv\Scripts\activate
# Linux/macOS :
# source .venv/bin/activate

# Installer les dépendances
pip install -r requirements.txt

# Copier le fichier d'exemple d'environnement
copy .env.example .env
# (Linux/macOS : cp .env.example .env)

# Éditer .env et renseigner GEMINI_API_KEY si vous voulez la synthèse IA (optionnel pour l'instant)
```

## Démarrage rapide

```bash
# Depuis le dossier backend (avec le venv activé) :
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Accéder à la documentation interactive Swagger :
- Documentation Swagger UI : [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- Health check : [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health)

## Exemple d'utilisation

### 1. Soumettre une vidéo à l'ingestion

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/jobs" \
  -H "Content-Type: application/json" \
  -d '{"url": "https://www.tiktok.com/@scout2015/video/6718335390845095173"}'
```

Réponse immédiate (`202 Accepted`) :
```json
{
  "job_id": "45722253-e991-49b8-a6e5-470a27e742ec",
  "status": "QUEUED",
  "url": "https://www.tiktok.com/@scout2015/video/6718335390845095173",
  "created_at": "2026-11-20T19:02:43.766103Z",
  "title": null,
  "file_path": null,
  "error": null
}
```

### 2. Consulter l'état du job

```bash
curl "http://127.0.0.1:8000/api/v1/jobs/45722253-e991-49b8-a6e5-470a27e742ec"
```

Réponse une fois le téléchargement terminé (`200 OK`) :
```json
{
  "job_id": "45722253-e991-49b8-a6e5-470a27e742ec",
  "status": "COMPLETED",
  "url": "https://www.tiktok.com/@scout2015/video/6718335390845095173",
  "created_at": "2026-11-20T19:02:43.766103Z",
  "title": "Scout 2015 on TikTok",
  "file_path": "C:\\Projet\\Videalithe\\backend\\storage\\temp\\Scout 2015 on TikTok_45722253-e991-49b8-a6e5-470a27e742ec.mp4",
  "error": null
}
```

## Licence

Ce projet est sous licence **GNU Affero General Public License v3.0 (AGPL-3.0)**. Consultez le fichier [LICENSE](LICENSE) pour plus de détails.
