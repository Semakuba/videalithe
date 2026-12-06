# Changelog

Toutes les modifications notables apportées au projet Vidéalithe sont consignées dans ce document.

Le format est basé sur [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et ce projet adhère aux principes de [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Les catégories de changements utilisées sont :
- `Added` pour les nouvelles fonctionnalités introduites.
- `Changed` pour les modifications de fonctionnalités existantes.
- `Deprecated` pour les fonctionnalités bientôt supprimées.
- `Removed` pour les fonctionnalités supprimées.
- `Fixed` pour les corrections de bugs.
- `Security` pour les correctifs de vulnérabilités.

## [1.0.0] - 2026-12-06

### Added
- Landing page avec hero intégré, grid pattern et gradient radial subtil.
- Modal de feedback (`Bug` / `Fonctionnalité` / `Autre`) + bouton flottant + mini-prompt de satisfaction (5s sur `ResultsView`) reliés à `POST /api/v1/feedback`.
- Modal de don Mobile Money (`DonateModal` : Airtel Money, M-Pesa, Orange Money, copie rapide du numéro et lien WhatsApp).
- Page Changelog intégrée dans l'application.
- Pied de page (`Footer`) avec accès Changelog, Feedback, Mobile Money et GitHub.
- Synthèse IA Gemini 3.5 structurée en 6 sections créatives sur un maximum de 12 frames clés.
- Pipeline complet de transcription Whisper (`int8`), extraction de scènes & palettes CIELAB, et analyse de mouvement Farnebäck.

### Changed
- Optimisations de performance majeures : `faster-whisper` en `int8`, pré-transcodage FFmpeg 480p H.264 avant OpenCV, et calcul Farnebäck sur flux 480p (~2 min 15 s pour une vidéo de 2 min sur CPU 2 cœurs).

## [0.1.0] - 2026-11-20

### Added
- Initialisation du dépôt et de l'architecture backend FastAPI sous Python 3.12.
- Endpoint `POST /api/v1/jobs` avec validation stricte Pydantic v2 (protection SSRF complète).
- Endpoint `GET /api/v1/jobs/{job_id}` avec récupération et suivi d'état des jobs en mémoire.
- Moteur d'exécution asynchrone non-bloquant (`asyncio.to_thread`, mutex `asyncio.Lock`).
- Registre d'ancrage anti-Garbage Collector `_BACKGROUND_TASKS` pour les tâches asynchrones.
- Ingestion vidéo via `yt-dlp` avec bypass anti-bot : impersonation Chrome (`curl_cffi`) et API mobile TikTok (`app_info: ["1180"]`).
- Nommage intelligent et défensif des fichiers : `<titre_sanitisé>_<uuid>.mp4` (sanitisation Windows, fallback "video").
- Système d'auto-update pour `yt-dlp` : vérification au démarrage, planification hebdomadaire APScheduler et endpoint manuel `POST /api/v1/admin/update-ytdlp`.
- Nettoyage automatique des fichiers résiduels en cas d'échec d'un job (`glob *job_id*`).
- Endpoints de surveillance et métadonnées système : `GET /health` et `GET /`.
- Middleware CORS configuré pour l'application cliente locale (`http://localhost:5173`).
- Gestion d'erreurs structurée avec statut `FAILED` et message d'erreur explicite.
- Suite de tests d'ingestion réels sous `backend/tests/test_pipeline_ytdlp.py`.
- Documentation complète du projet : `README.md`, `LICENSE` (AGPL-3.0), `CONTRIBUTING.md`, `docs/QUICKSTART.md`, `docs/ROADMAP.md`.
- Configuration centralisée basée sur `pydantic-settings` avec gabarit d'environnement exhaustif `backend/.env.example`.

### Fixed
- Élimination de la redirection HTTP 307 sur `POST /api/v1/jobs` en déclarant la route sans slash terminal (`@router.post("")`).
- Vulnérabilité de contournement userinfo dans les URLs (`https://tiktok.com@evil.com` rejeté avec un code 422).
- Gestion des adresses IPv6 bracketées (`[::1]`) lors de l'analyse d'adresses IP privées.
- Échec du sélecteur de format YouTube obsolète remplacé par `format: "bv*+ba/b"` avec fusion FFmpeg MP4.
- Blocage de la boucle d'événements asyncio lors des téléchargements lourds (délégation synchrone via `asyncio.to_thread`).
- Disparition silencieuse des tâches asyncio provoquée par le Garbage Collector de Python (corrigée par ancrage).
- Incompatibilité de l'argument d'impersonation dans `yt-dlp` résolue via l'objet typé `ImpersonateTarget`.

### Security
- Défense en profondeur contre les attaques SSRF (Server-Side Request Forgery) sur la création de jobs.
- Blocage des adresses IP privées, réservées, de bouclage et des noms d'hôtes locaux (`.local`, `.internal`).
- Validation stricte des domaines supportés par liste blanche (`tiktok.com`, `youtube.com`, `instagram.com`, etc.).
- Exclusion absolue des fichiers de secrets (`.env`, `backend/.env`) du suivi Git via `.gitignore`.

---

## Format des versions

Ce projet applique rigoureusement les règles de [Semantic Versioning](https://semver.org/spec/v2.0.0.html) :
- **MAJOR** : Modifications majeures introduisant des ruptures de compatibilité d'API.
- **MINOR** : Ajout de fonctionnalités rétrocompatibles (nouvelles briques du pipeline d'analyse).
- **PATCH** : Corrections de bugs et améliorations de stabilité rétrocompatibles.
