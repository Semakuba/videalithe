# Vidéalithe

> Analyse automatisée de vidéos courtes : transcription audio, frames clés, palettes chromatiques, techniques d'animation. Pour créateurs et motion designers.

[![Python 3.12](https://img.shields.io/badge/python-3.12-blue.svg)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688.svg)](https://fastapi.tiangolo.com/)
[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL_3.0-blue.svg)](LICENSE)
[![Status: v1.0.0 Stable](https://img.shields.io/badge/status-v1.0.0_stable-008C6F.svg)](#)

## 🚀 Statut du projet

Vidéalithe **v1.0.0 stable** est une station complète d'analyse vidéo multimodale open-source (backend FastAPI + frontend React/Vite) prête pour une utilisation locale ou auto-hébergée.

Voir l'historique complet dans [CHANGELOG.md](CHANGELOG.md) (ou via la page **Changelog** intégrée dans le pied de page de l'application).

## Le problème résolu

Analyser une vidéo TikTok, un Reel ou un Short demande aujourd'hui de la visionner image par image, de relever manuellement les codes couleur, d'isoler les courbes d'accélération et de transcrire l'audio à la main. C'est un processus fastidieux, imprécis et chronophage que Vidéalithe automatise de bout en bout pour les créateurs et motion designers.

## Fonctionnalités (v1.0.0)

- ✅ **Ingestion multi-source** : URL TikTok, YouTube, Instagram, Facebook, X (`yt-dlp` + `curl_cffi`) ou upload de fichier local
- ✅ **Protection SSRF & validation stricte** Pydantic v2
- ✅ **Transcription audio** `faster-whisper` (`int8`, timestamps mot-à-mot, langue auto-détectée)
- ✅ **Extraction de scènes & palettes CIELAB** (5 couleurs dominantes par scène via OpenCV + k-means)
- ✅ **Analyse de mouvement** Farnebäck optical flow (easing, cuts, transitions)
- ✅ **Synthèse IA Gemini 3.5** en 6 sections créatives (hook, palette, rythme, mouvement, style, cohérence) sur 12 frames clés
- ✅ **Progression temps réel** via WebSocket (`AnalysisProgressBar`) + vue résultats interactive (`ResultsView`)
- ✅ **Landing page intégrée, thèmes Light/Dark, Feedback & Changelog** intégrés

## 📸 Screenshots

> *Captures de l'interface v1.0.0 (remplacer les placeholders par vos captures dans `docs/screenshots/` si souhaité)* :

- **Landing Page (Light Mode)** : `![Landing Light](docs/screenshots/landing-light.png)` *(placeholder)*
- **Landing Page (Dark Mode)** : `![Landing Dark](docs/screenshots/landing-dark.png)` *(placeholder)*
- **Vue Résultats & Synthèse IA** : `![Results View](docs/screenshots/results-view.png)` *(placeholder)*

## ⚡ Performance

- **~2 min 15 s** pour analyser une vidéo de **2 minutes** (calibré pour CPU 2 cœurs / 8 Go RAM sans AVX2, type Intel i7-2620M).
- Optimisations clés : pré-transcodage FFmpeg 480p H.264 avant OpenCV, `faster-whisper` en `int8`, flux optique Farnebäck exécuté sur la version 480p, et synthèse Gemini 3.5 plafonnée à 12 frames représentatives.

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

## 💛 Soutenir le projet

Vidéalithe est gratuit et open-source. Si le projet vous aide, vous pouvez soutenir le développement via **Mobile Money** (Airtel Money, M-Pesa, Orange Money) :

- **Numéro Mobile Money** : `+243980709291`
- **WhatsApp** : [wa.me/243980709291](https://wa.me/243980709291)

## Licence

Ce projet est sous licence **GNU Affero General Public License v3.0 (AGPL-3.0)**. Consultez le fichier [LICENSE](LICENSE) pour plus de détails.
