# Roadmap — Vidéalithe

Vision du projet et jalons de développement.

## Vision

Vidéalithe est un atelier d'analyse pour créateurs et motion designers. Il permet de soumettre un lien vidéo court (TikTok, YouTube Shorts, Instagram Reels) et d'en extraire automatiquement une fiche technique complète :
- Transcription intégrale synchronisée au mot près (timestamps)
- Palettes chromatiques dominantes par scène clé
- Analyse cinétique et dynamique (courbes d'accélération, vélocité, transitions)
- Synthèse IA multimodale des choix créatifs, du rythme et de la structure narrative

---

## Jalons

### ✅ v0.1.0 — Pipeline d'ingestion (terminé, alpha, novembre 2026)
- Validation d'URL stricte via Pydantic v2 avec protection SSRF complète (blocage IP privées, loopback IPv4/IPv6, bypass userinfo `@`, sous-domaines trompeurs)
- Ingestion asynchrone non-bloquante avec gestion d'état en mémoire (`QUEUED`, `DOWNLOADING`, `COMPLETED`, `FAILED`)
- Exécution isolée via `asyncio.to_thread` et synchronisation d'état sécurisée via `asyncio.Lock`
- Protection des tâches en arrière-plan contre le Garbage Collector via registre `_BACKGROUND_TASKS`
- Téléchargement résilient avec `yt-dlp` : usurpation d'empreinte navigateur (`curl_cffi` + `ImpersonateTarget.from_str("chrome")`) et ciblage API mobile TikTok (`app_info: ["1180"]`)
- Nommage intelligent et défensif des fichiers : `<titre_sanitisé>_<uuid>.mp4` (compatible Windows)
- Automatisation des mises à jour de `yt-dlp` : vérification au démarrage, tâche planifiée hebdomadaire via APScheduler et endpoint manuel `POST /api/v1/admin/update-ytdlp`
- Nettoyage automatique des fichiers résiduels en cas d'échec
- Endpoints de surveillance : `GET /health` et `GET /`

### 🚧 v0.2.0 — Extraction audio WAV (en cours)
- Extraction d'une piste audio normalisée WAV 16kHz mono PCM via sous-processus FFmpeg non-bloquant
- Nouvelle transition d'état d'ingestion : `DOWNLOADING` → `EXTRACTING_AUDIO` → `COMPLETED`
- Ajout du champ `audio_path` dans le schéma de réponse de job
- Validation d'intégrité de l'échantillon audio via `ffprobe`
- Gestion des erreurs et timeout subprocess dédié

### 📋 v0.3.0 — Transcription Whisper (Q4 2026)
- Intégration de `faster-whisper` propulsé par CTranslate2
- Sélection configurable du modèle via l'environnement (`tiny`, `base`, `small`, `medium`, `large-v3`)
- Découpage et horodatage mot à mot (`word_timestamps=True`)
- Détection d'activité vocale (VAD Silero intégrée) pour éliminer les silences
- Ajout du champ structuré `transcript` dans la réponse de job
- Ouverture des premières contributions et PRs externes sur l'analyse audio

### 📋 v0.4.0 — Extraction frames clés & palettes chromatiques (Q4 2026)
- Décodage vidéo et échantillonnage d'images clés à 1 fps via OpenCV headless
- Détection automatique des changements de scène (comparaison d'histogrammes HSV et distance de Bhattacharyya)
- Extraction de palettes chromatiques par scène via clustering k-means dans l'espace colorimétrique CIELAB (5 teintes représentatives)
- Encodage et compression des miniatures au format WebP (q85)
- Champs `frames` et `palettes` ajoutés à la réponse d'analyse

### 📋 v0.5.0 — Analyse cinétique & flux optique (Q1 2027)
- Calcul de flux optique dense via l'algorithme de Gunnar Farnebäck
- Extraction de la courbe de vélocité globale et de la magnitude du mouvement image par image
- Classification automatique des accélérations : `linear`, `ease-in`, `ease-out`, `ease-in-out`
- Détection des transitions de montage (cuts francs, fondus, balayages)
- Métadonnées cinétiques associées à chaque segment de scène

### 📋 v0.6.0 — Synthèse IA multimodale Gemini (Q1 2027)
- Sélection algorithmique de 3 à 5 frames clés les plus représentatives
- Appel multimodal via le SDK officiel `google-genai` v3+ (modèle `gemini-4-hydrogen` avec repli résilient sur `gemini-2.5-flash`)
- Génération d'une synthèse experte : analyse du rythme de montage, de la direction artistique et des techniques d'animation
- Gestion stricte des quotas et gestion de repli gracieux si `GEMINI_API_KEY` est absente
- Champ `ai_synthesis` injecté dans la réponse finale

### 📋 v0.7.0 — Streaming temps réel & WebSocket (Q1 2027)
- Endpoint WebSocket bidirectionnel `/ws/jobs/{id}`
- Diffusion des événements granulaires : `JOB_PROGRESS`, `TRANSCRIPTION_CHUNK`, `FRAME_EXTRACTED`, `JOB_COMPLETED`, `JOB_FAILED`
- Pont IPC thread-safe reliant les processus de calcul à la boucle d'événements (`multiprocessing.Queue` + `janus` + `asyncio.run_coroutine_threadsafe`)
- Mécanisme de heartbeat keep-alive serveur (ping/pong 20s)

### 📋 v1.0.0 — Interface React & formats d'export (Q1 2027)
- Application web moderne : React 19, TypeScript, Vite, Tailwind CSS
- Composants clés : barre d'ingestion `UrlInputBar`, lecteur karaoké interactif `TranscriptViewer`, galerie `FrameGallery`, nuancier `PaletteSwatchCard`, timeline `MotionTimeline`
- Génération et téléchargement d'exports professionnels :
  - Montage vidéo : EDL (DaVinci Resolve), FCPXML (Final Cut Pro / Premiere)
  - Données : CSV, JSON complet
- Option de packaging desktop local multiplateforme via Tauri 2.0

### 📋 v2.0.0 — Post-MVP & fonctionnalités avancées
- Analyse comparative de lots de vidéos (détection de patterns viraux communs)
- Détecteur de hook (analyse des 3 premières secondes : impact visuel, dynamique audio, rétention)
- Moteur de recommandations d'amélioration pour le motion design
- Extension / plugin natif pour Adobe Premiere Pro
- API publique documentée avec quotas et clés d'accès

---

## Priorités de développement

L'ordre de conception est strictement linéaire et séquentiel, chaque jalon s'appuyant sur les livrables du précédent :
- **v0.2 → v0.3** : L'inférence Whisper requiert la piste audio normalisée WAV 16kHz.
- **v0.3 → v0.4** : L'extraction de scènes et palettes est enrichie par les repères textuels du transcript.
- **v0.4 → v0.5** : Le calcul du flux optique et du mouvement s'effectue sur les frames décodées.
- **v0.5 → v0.6** : La synthèse IA multimodale nécessite l'ensemble des données structurées (texte, frames, rythme).
- **v0.6 → v0.7** : Le WebSocket diffuse en streaming les événements générés par les briques v0.2 à v0.6.
- **v0.7 → v1.0** : L'interface utilisateur consomme les flux temps réel exposés par le WebSocket.

---

## Contributions

Pour soumettre une contribution, veuillez consulter le guide [CONTRIBUTING.md](../CONTRIBUTING.md). Les pull requests externes seront officiellement ouvertes à partir du jalon v0.3.0.
