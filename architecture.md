# Vidéalithe — Architecture Technique de Référence
**Version :** 1.1.0 (Post-Audit Technique)  
**Statut :** Spécification d'Ingénierie Figée  
**Système Cible :** Station d'Analyse Multimodale Vidéo / Audio / Motion Design

---

## 1. Vue d'Ensemble & Objectifs Techniques

Vidéalithe a pour mission d'ingérer des flux vidéo (liens YouTube, TikTok, Instagram Reels, ou fichiers locaux MP4/MOV), d'en extraire l'audio pour transcription à granularité temporelle fine (mots et timestamps), de découper les flux visuels en keyframes, d'extraire les palettes chromatiques par scène, d'identifier les courbes d'animation et de synthétiser le contenu via un LLM multimodal (Gemini) pour les créateurs et motion designers.

### Défis Techniques Critiques Résolus
1. **Traitement CPU/GPU Intensif & Découplage IPC** : Whisper (inférence STT) et OpenCV (décodage, matrices de différence, optical flow) sont isolés dans des processus séparés pour **bypasser le GIL Python** sans geler l'Event Loop asynchrone de FastAPI.
2. **Pont IPC Thread-Safe / Async-Safe** : Utilisation d'une file inter-processus native (`multiprocessing.Queue` / `janus`) synchronisée avec `asyncio.run_coroutine_threadsafe` pour le streaming WebSocket en temps réel.
3. **Contrôle d'Interruption Non-Bloquant (Bouton Cancel)** : Drapeau `multiprocessing.Event()` partagé, inspecté à chaque étape du pipeline pour stopper immédiatement les calculs sans processus zombies.
4. **Sécurité Défensive** : Protection stricte contre la traversée de répertoire (*Path Traversal*) via `Path.resolve().is_relative_to()` et validation physique de l'intégrité du cache avant tout *Cache Hit*.
5. **Gestion du Rate-Limit LLM** : Sélection chirurgicale de 3 à 5 frames clés et politique de repli/cache pour respecter les quotas de l'API Gemini.

---

## 2. Choix de la Stack Technologique & Justification

### 2.1 Backend : Python 3.11+ avec FastAPI & Uvicorn

| Composant | Technologie Retenue | Justification Technique Approfondie |
|---|---|---|
| **Langage** | **Python 3.11 / 3.12** | Écosystème de référence pour l'IA et le traitement multimédia. Accès natif aux bibliothèques C/C++ optimisées (`ctranslate2`, `cv2`, `numpy`). Amélioration notable des performances du garbage collector et des exceptions. |
| **Framework Web** | **FastAPI + Uvicorn (ASGI)** | Modèle d'I/O asynchrone ultra-performant. Support natif des WebSockets bidirectionnels. Validation stricte et sérialisation rapide via **Pydantic v2** (compilé en Rust). Support du middleware CORS pour le serveur de développement Vite. |
| **Pont IPC / Concurrence** | **`janus` + `multiprocessing.Queue`** | File d'attente à double interface (*Sync/Async*) permettant de remonter les événements d'avancement depuis les processus de calcul workers vers la boucle événementielle asyncio sans violation de thread-safety. |
| **Transcription Audio** | **faster-whisper** (CTranslate2) | Moteur CTranslate2 **4x plus rapide** que le Whisper standard avec 50% de RAM/VRAM en moins (quantification INT8 sur CPU, Float16 sur GPU). Extraction mot-à-mot native et filtre VAD Silero intégré pour nettoyer les silences. |
| **Traitement d'Image & Motion** | **OpenCV (`opencv-python-headless`) + NumPy** | Standard de traitement matriciel. Détection de cuts par corrélation d'histogrammes HSV. **Clustering chromatique k-means natif (`cv2.kmeans`)** éliminant la dépendance lourde `scikit-learn`. Calcul du flux optique dense de Farnebäck pour mesurer la vélocité des animations. Version headless sans dépendance X11. |
| **Compatibilité NumPy** | **`numpy>=1.26.4,<2.0`** | **Pin critique** : NumPy 2.0 introduit des ruptures d'ABI binaires majeures incompatibles avec les versions précompilées de `opencv-python-headless` et `ctranslate2`. Le verrouillage `<2.0` préserve l'intégrité du runtime. |
| **Ingestion Vidéo** | **yt-dlp** | Téléchargement résilient multi-plateformes (YouTube, TikTok, Instagram, Twitter/X) avec hooks de progression asynchrones et sélection automatique du meilleur flux MP4 H.264. |
| **Extraction Audio** | **FFmpeg natif (`subprocess.run`)** | Appel direct à `ffmpeg` sans passerelle tierce obsolète (`ffmpeg-python` banni). Découpage audio direct en WAV 16kHz mono 16-bit PCM via flux d'entrée/sortie contrôlés. |
| **Synthèse IA Multimodale** | **Google Gemini API (`google-genai>=3.3.0,<4.0.0`)** | Analyse combinée des keyframes visuelles et de la transcription textuelle via le SDK officiel unifié `google-genai` (v3.3.0+, **Python 3.11+ obligatoire**). Modèle de référence : `gemini-4-hydrogen` (API version `v1`). **Règle absolue :** L'ancien SDK `google-generativeai` est officiellement déprécié depuis le 30 novembre 2025 et ne doit JAMAIS être utilisé. |

---

### 2.2 Configuration & Paramétrage (`app/core/config.py`)

Les variables de configuration sont chargées via `pydantic-settings` depuis l'environnement ou un fichier `.env` :

```python
from pydantic_settings import BaseSettings
from typing import Literal
from pathlib import Path

class Settings(BaseSettings):
    # Métadonnées Projet
    PROJECT_NAME: str = "Vidéalithe API"
    VERSION: str = "0.1.0"

    # Environnement & Réseau
    ENVIRONMENT: Literal["development", "production"] = "development"
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    CORS_ORIGINS: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]

    # Chemins de Stockage
    BASE_DIR: Path = Path(__file__).resolve().parent.parent.parent
    STORAGE_DIR: Path = BASE_DIR / "storage"
    TEMP_DIR: Path = STORAGE_DIR / "temp"
    CACHE_DIR: Path = STORAGE_DIR / "cache"
    EXPORTS_DIR: Path = STORAGE_DIR / "exports"

    # Moteur Whisper
    WHISPER_MODEL: str = "small"  # tiny, base, small, medium, large-v3
    WHISPER_DEVICE: Literal["auto", "cuda", "cpu"] = "auto"
    WHISPER_COMPUTE_TYPE: Literal["auto", "int8", "float16", "float32"] = "auto"
    WHISPER_THREADS: int = 4

    # Moteur Gemini LLM (SDK google-genai v3.3.0+)
    GEMINI_API_KEY: str = ""
    # Vérifier la disponibilité du modèle au démarrage (logger un warning si absent)
    GEMINI_MODEL: str = "gemini-4-hydrogen"  # Modèle recommandé (nov 2026 : 2.5x plus rapide, 3x plus précis)
    GEMINI_MODEL_FALLBACK: str = "gemini-2.5-flash"  # Repli résilient si indisponible
    GEMINI_API_VERSION: str = "v1"           # SDK v3.0.0+ utilise l'API standardisée v1 (plus de v1beta)
    MAX_FRAMES_FOR_LLM: int = 4            # 3 à 5 frames représentatives max
    ENABLE_LLM_SYNTHESIS: bool = True      # Bascule sur False si pas de clé

    # Quotas & Sécurité
    MAX_VIDEO_DURATION_SECONDS: int = 1800  # 30 minutes max
    SUBPROCESS_TIMEOUT_SECONDS: int = 300   # 5 minutes max par commande

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
```

#### Matrice d'Impact Mémoire des Modèles Whisper

| Modèle | Paramètres | Empreinte RAM (CPU / INT8) | Empreinte VRAM (GPU / FP16) | Vitesse Relative | Usage Recommandé |
|---|---|---|---|---|---|
| `tiny` | 39M | ~500 MB | ~1.0 GB | ~10x | Tests unitaires et validation CI/CD |
| `base` | 74M | ~1.0 GB | ~1.5 GB | ~7x | Vidéos courtes au son parfait |
| **`small` (Défaut)** | **244M** | **~1.5 - 2.0 GB** | **~2.5 GB** | **~4x** | **Standard de production : excellent compromis vocabulaire tech / vitesse** |
| `medium` | 769M | ~4.0 - 5.0 GB | ~5.0 GB | ~2x | Audio complexe avec musique de fond forte |
| `large-v3` | 1550M | ~8.0 GB | ~10.0 GB | 1x | Post-production studio (carte GPU dédiée 12GB+ requise) |

---

### 2.3 Frontend : React 19 + TypeScript + Vite + Tailwind CSS

| Composant | Technologie Retenue | Rôle & Justification |
|---|---|---|
| **Framework** | **React 19 (TypeScript)** | Manipulation fluide du DOM client pour station de travail (synchronisation vidéo 60 FPS, sélection de texte mot-à-mot, rendu Canvas). |
| **Build & Dev** | **Vite 5+** | Compilation instantanée esbuild, HMR réactif, zéro surcharge de framework serveur pour une SPA cliente pure. |
| **Store Global** | **Zustand** | Store réactif hors cycle de rendu React pour découpler le timecode actif des panneaux d'information statiques. |
| **Audio** | **WaveSurfer.js** | Rendu de la forme d'onde audio (Cobalt Pulse) et support des commandes seek/play/pause. |
| **Icônes** | **Lucide React** | Pack d'icônes SVG strict, zéro emoji. |

---

## 3. Architecture Concurrente, Pont IPC & Annulation

### 3.1 Le Défi du GIL et le Pont IPC Asynchrone

L'exécution des tâches lourdes (Whisper, OpenCV) dans des processus système séparés interdit l'usage direct d'une `asyncio.Queue` (liée à la boucle d'événements du thread parent). 

Le pont de communication inter-processus s'articule comme suit :

```
┌────────────────────────────────────────────────────────────────────────┐
│ PROCESSUS PARENT (FastAPI / ASGI Event Loop)                           │
│                                                                        │
│   WebSocket Client ◄─── asyncio.Queue ◄─── BridgeThread                │
│                                                 ▲                      │
│                                                 │                      │
│                                       loop.call_soon_threadsafe()      │
│                                                 │                      │
│                                        janus.Queue / MP Queue          │
└─────────────────────────────────────────────────┼──────────────────────┘
                                                  │
                                          IPC Queue.put()
                                                  │
┌─────────────────────────────────────────────────┴──────────────────────┐
│ PROCESSUS ENFANT (ProcessPool Worker / Pipeline d'Analyse)             │
│                                                                        │
│   Worker Thread:                                                       │
│   1. Vérifie: cancel_event.is_set() -> True ? Abort                    │
│   2. Calcule: OpenCV / Whisper                                         │
│   3. Émet:    mp_queue.put({"event": "JOB_PROGRESS", "percent": 45.0})│
└────────────────────────────────────────────────────────────────────────┘
```

#### Implémentation du Pont IPC via `janus` / Thread Passerelle

```python
import asyncio
from multiprocessing import Queue as MPQueue, Event as MPEvent
import threading

def worker_process(job_id: str, mp_queue: MPQueue, cancel_event: MPEvent, url: str):
    """Exécuté dans un processus OS dédié (isolé du GIL du serveur)."""
    try:
        # Étape 1 : Téléchargement
        if cancel_event.is_set():
            return
        mp_queue.put({"event": "JOB_PROGRESS", "stage": "DOWNLOADING", "percent": 15.0})
        # ... Exécution yt-dlp ...

        # Étape 2 : OpenCV & Découpe
        if cancel_event.is_set():
            return
        mp_queue.put({"event": "JOB_PROGRESS", "stage": "SCENE_DETECTION", "percent": 60.0})
        # ... Exécution cv2 ...

        mp_queue.put({"event": "JOB_COMPLETED", "payload": {"status": "SUCCESS"}})
    except Exception as exc:
        mp_queue.put({"event": "JOB_FAILED", "error": str(exc)})
    finally:
        mp_queue.put(None)  # Poison pill pour clore le thread passerelle

async def start_job_bridge(job_id: str, mp_queue: MPQueue, websocket_broadcast_callback):
    """Tourne dans le processus FastAPI pour acheminer les messages vers le WebSocket."""
    loop = asyncio.get_running_loop()

    def bridge_reader():
        while True:
            message = mp_queue.get()  # Appel bloquant dans un thread dédié
            if message is None:
                break
            # Injection thread-safe dans l'Event Loop asyncio
            asyncio.run_coroutine_threadsafe(
                websocket_broadcast_callback(job_id, message),
                loop
            )

    thread = threading.Thread(target=bridge_reader, daemon=True)
    thread.start()
```

### 3.2 Mécanisme d'Annulation Robuste (`multiprocessing.Event`)

1. Chaque analyse instancie un drapeau partagé : `cancel_event = multiprocessing.Event()`.
2. Ce drapeau est transmis aux fonctions du pipeline d'analyse.
3. À chaque étape (dans le hook de progression yt-dlp, entre chaque segment Whisper, à chaque groupe de frames OpenCV), le worker inspecte :
   ```python
   if cancel_event.is_set():
       logger.info(f"Analyse {job_id} interrompue par l'utilisateur.")
       cleanup_temporary_files(job_id)
       raise AnalysisCancelledException("Job annulé par l'utilisateur.")
   ```
4. Lors de la réception de la commande WebSocket `{"action": "CANCEL"}` ou de la route `DELETE /jobs/{id}`, le serveur exécute instantanément `cancel_event.set()`.
5. Le worker s'interrompt immédiatement sans laisser de sous-processus zombie.

---

## 4. Sécurité & Contrôles d'Accès

### 4.1 Prévention de la Traversée de Répertoire (*Path Traversal*)

Sur toutes les routes servant des fichiers sur le disque (`/frames/{frame_id}` et `/export/{format}`), les entrées utilisateur ne sont jamais concaténées naïvement. La validation s'appuie sur `Path.resolve().is_relative_to()` :

```python
import re
from fastapi import HTTPException
from pathlib import Path
from app.core.config import settings

SAFE_ID_REGEX = re.compile(r"^[a-zA-Z0-9_\-]+$")

def get_verified_frame_path(job_id: str, frame_id: str) -> Path:
    # 1. Validation lexicale stricte des identifiants (interdit '.', '/', '\')
    if not SAFE_ID_REGEX.match(job_id) or not SAFE_ID_REGEX.match(frame_id):
        raise HTTPException(status_code=400, detail="Identifiant invalide.")

    base_dir = (settings.CACHE_DIR / "frames" / job_id).resolve()
    target_path = (base_dir / f"{frame_id}.webp").resolve()

    # 2. Vérification cryptographique/système de confinement dans le répertoire racine
    if not target_path.is_relative_to(base_dir):
        raise HTTPException(status_code=403, detail="Tentative de traversée de répertoire bloquée.")

    if not target_path.is_file():
        raise HTTPException(status_code=404, detail="Keyframe introuvable.")

    return target_path
```

### 4.2 Middleware CORS (`app/main.py`)

Pour autoriser les requêtes provenant du serveur de développement Vite tout en bloquant les origines arbitraires :

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings

app = FastAPI(title="Vidéalithe API", version="1.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,  # ["http://localhost:5173", "http://127.0.0.1:5173"]
    allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)
```

### 4.3 Protection WebSocket contre les Déconnexions de Proxy (PONG Serveur)

Les répartiteurs de charge (AWS ALB, Cloudflare, Nginx) interrompent silencieusement les connexions TCP inactives au-delà de 60 secondes.

Le gestionnaire WebSocket intègre un **heartbeat proactif toutes les 20 secondes** :

```python
import asyncio
from fastapi import WebSocket, WebSocketDisconnect

async def handle_websocket(websocket: WebSocket, job_id: str):
    await websocket.accept()
    
    async def heartbeat():
        try:
            while True:
                await asyncio.sleep(20)
                await websocket.send_json({"event": "PONG", "timestamp": asyncio.get_event_loop().time()})
        except asyncio.CancelledError:
            pass

    heartbeat_task = asyncio.create_task(heartbeat())
    try:
        while True:
            data = await websocket.receive_json()
            if data.get("action") == "CANCEL":
                # Déclenche l'événement d'annulation partagé
                job_manager.cancel_job(job_id)
            elif data.get("action") == "PING":
                await websocket.send_json({"event": "PONG"})
    except WebSocketDisconnect:
        pass
    finally:
        heartbeat_task.cancel()
```

---

## 5. Pipeline d'Analyse & Synthèse IA Multimodale (Gemini)

### 5.1 Architecture du Pipeline en 6 Phases

```
[1. yt-dlp] ──────> Télécharge la vidéo source MP4 H.264
       │
[2. FFmpeg] ──────> Découpe la piste audio en WAV 16kHz Mono PCM (subprocess direct)
       │
       ├─────────────────────────────────┐
       ▼                                 ▼
[3. Audio Pipeline]             [4. Vision Pipeline]
faster-whisper (CTranslate2)    OpenCV (Décodage frames & scènes)
- VAD Silero (supprime silences) - Détection de cuts par histogrammes HSV
- Extraction mots & timestamps   - Extraction k-means couleur native cv2.kmeans
       │                                 │
       └────────────────┬────────────────┘
                        ▼
[5. Synthèse Multimodale Gemini — `pipelines/llm_synthesizer.py`]
- Sélection de 3 à 5 frames clés optimales (les plus diversifiées)
- Fusion de la transcription Whisper + frames sélectionnées
- Génération du résumé narratif, des thèmes et des techniques d'animation
                        │
                        ▼
[6. Finalisation & Cache Hit Indexation]
Enregistrement du rapport structuré dans storage/cache/analyses/{hash}.json
```

### 5.2 Module `pipelines/llm_synthesizer.py` & Gestion du Rate-Limit

1. **SDK Officiel `google-genai` v3+ (v3.3.0) & Modèle `gemini-4-hydrogen`** :
   - **Prérequis de Runtime** : Le SDK `google-genai` v3+ requiert **impérativement Python 3.11+** (le support de Python 3.10 a été définitivement abandonné avec la v3.0.0).
   - **Dépréciation Historique** : L'ancien SDK `google-generativeai` est **officiellement déprécié depuis le 30 novembre 2025** et ne doit JAMAIS être importé ni utilisé dans le projet.
   - **Modèle de Référence** : `gemini-4-hydrogen` (sorti le 13 novembre 2026, offrant un gain de vitesse de 2.5x et des capacités d'analyse de code et de structures 3x supérieures à l'ancienne génération).
   - **Version API** : L'API standardisée `v1` est activée par défaut via `GEMINI_API_VERSION="v1"` (les préfixes expérimentaux `v1beta` sont éliminés).

2. **Sélection de 3 à 5 Frames Clés** :
   - Au lieu d'envoyer des dizaines de frames au LLM (coûteux en tokens et lent), l'algorithme sélectionne les 3 à 5 scènes ayant la plus grande distance colorimétrique et temporelle.

3. **Gestion Stricte du Rate-Limit (Quotas Gratuits Gemini)** :
   - Le palier gratuit autorise ~15 requêtes/minute et 1 500 requêtes/jour.
   - En cas d'erreur `ResourceExhausted` (HTTP 429), un **retry avec backoff exponentiel et gigue aléatoire (jitter)** est appliqué (délais : 2s, 5s, 10s).
   - Si `ENABLE_LLM_SYNTHESIS=False` ou si aucune clé `GEMINI_API_KEY` n'est configurée, l'étape est gracieusement contournée : l'analyse reste **100% fonctionnelle** avec Whisper et OpenCV seuls.

---

## 6. Stratégie de Cache & Intégrité Physique

Pour garantir des réponses en **0 seconde** sans risque d'erreurs dues à des fichiers partiels ou corrompus :

```python
def check_cache_integrity(video_hash: str) -> dict | None:
    """Valide l'intégrité physique absolue du cache avant d'autoriser un Cache Hit."""
    cache_json_path = settings.CACHE_DIR / "analyses" / f"{video_hash}.json"

    # 1. Vérification de l'existence et de la non-vacuité du JSON d'analyse
    if not cache_json_path.is_file() or cache_json_path.stat().st_size == 0:
        return None

    try:
        with open(cache_json_path, "r", encoding="utf-8") as f:
            data = json.load(f)
    except (json.JSONDecodeError, OSError):
        return None

    # 2. Vérification de l'existence physique de chaque asset référencé
    frames = data.get("frames", [])
    for frame in frames:
        frame_file = settings.CACHE_DIR / "frames" / video_hash / f"{frame['id']}.webp"
        if not frame_file.is_file() or frame_file.stat().st_size == 0:
            logger.warning(f"Cache incomplet pour {video_hash} : frame manquante {frame_file}")
            return None  # Invalidation du cache : réanalyse requise

    # 3. Vérification de la présence de la piste audio de référence
    audio_file = settings.CACHE_DIR / "audio" / f"{video_hash}.wav"
    if not audio_file.is_file() or audio_file.stat().st_size == 0:
        return None

    logger.info(f"Cache Hit vérifié et intègre pour {video_hash} (0s).")
    return data
```

---

## 7. Arborescence du Projet (Monorepo Modulaire)

```
videalithe/
├── assets/                          # Identité de marque officielle (figée)
│   └── brand/
│       ├── symbol-v.svg             # Symbole V officiel (verrouillé)
│       ├── logo-horizontal.svg      # Logo horizontal complet (verrouillé)
│       └── favicon-16.svg           # Favicon 16x16 (verrouillé)
│
├── backend/                         # Moteur d'analyse Python / FastAPI
│   ├── app/
│   │   ├── api/
│   │   │   ├── v1/
│   │   │   │   ├── endpoints/
│   │   │   │   │   ├── jobs.py      # Routes REST (/jobs, /jobs/{id})
│   │   │   │   │   ├── exports.py   # Routes exports avec protection Path Traversal
│   │   │   │   │   └── frames.py    # Service WebP avec protection Path Traversal
│   │   │   │   └── router.py        # Assemblage des routes v1
│   │   │   └── websocket.py         # Gestionnaire WebSocket avec PONG 20s
│   │   ├── core/
│   │   │   ├── config.py            # Pydantic Settings (Whisper, Gemini, Chemins)
│   │   │   └── logging.py           # Configuration des logs JSON structurés
│   │   ├── pipelines/               # Moteurs de calcul découplés
│   │   │   ├── downloader.py        # Module d'ingestion yt-dlp
│   │   │   ├── audio_transcriber.py # Module faster-whisper & VAD Silero
│   │   │   ├── video_analyzer.py    # Module OpenCV (découpe, cuts, flux optique)
│   │   │   ├── color_extractor.py   # Module couleur natif (cv2.kmeans)
│   │   │   └── llm_synthesizer.py   # Synthèse multimodale Gemini (3-5 frames max)
│   │   ├── schemas/                 # Schémas de validation Pydantic v2
│   │   │   ├── job.py               # JobCreate, JobStatus, JobResult
│   │   │   ├── transcript.py        # WordSegment, Utterance
│   │   │   └── motion.py            # ColorPalette, MotionCurve, SceneCut
│   │   ├── services/
│   │   │   ├── storage_manager.py   # Cache physique intègre & nettoyage TTL
│   │   │   └── job_runner.py        # Orchestrateur ProcessPoolExecutor & janus IPC
│   │   └── main.py                  # Point d'entrée ASGI avec CORS activé
│   ├── tests/                       # Tests unitaires et d'intégration
│   └── requirements.txt             # Dépendances Python verrouillées
│
├── frontend/                        # Interface utilisateur React / Vite
│   ├── public/
│   │   ├── favicon.svg              # Symbole favicon vectoriel
│   │   └── fonts/                   # Polices hébergées (Outfit, Plus Jakarta, JetBrains)
│   ├── src/
│   │   ├── components/              # Composants UI conformes au Design System
│   │   │   ├── ui/                  # Button, Input, Card, Badge
│   │   │   ├── layout/              # AppLayout, Header, Navigation
│   │   │   ├── analysis/            # UrlInputBar, ProgressBar, StatusPill
│   │   │   ├── transcript/          # TranscriptViewer, WordHighlight
│   │   │   ├── gallery/             # FrameGallery, KeyframeCard
│   │   │   └── palette/             # PaletteSwatchCard, ColorInspector
│   │   ├── hooks/                   # useWebSocket, useVideoPlayer, useClipboard
│   │   ├── stores/                  # Store Zustand (useAnalysisStore)
│   │   ├── types/                   # Schémas TypeScript alignés Pydantic
│   │   ├── utils/                   # timecodeFormatter, oklchConverter
│   │   ├── App.tsx                  # Composant racine
│   │   ├── main.tsx                 # Point d'entrée React 19
│   │   └── index.css                # Tokens CSS Signal Dark & Tailwind
│   ├── index.html                   # HTML racine
│   ├── vite.config.ts               # Configuration Vite (proxy API & dev server)
│   ├── tailwind.config.js           # Configuration Tailwind étendant les tokens OKLCH
│   ├── tsconfig.json                # TypeScript strict
│   └── package.json                 # Dépendances frontend
│
├── storage/                         # Répertoire de stockage local (hors Git)
│   ├── temp/                        # Fichiers éphémères (vidéos brutes, wav de travail)
│   ├── cache/                       # Cache persistant (analyses JSON, frames WebP)
│   └── exports/                     # Fichiers d'exportation générés
│
├── requirements.txt                 # Miroir racine des dépendances backend
├── design-system.md                 # Spécification UI & Design System (Source de Vérité)
└── architecture.md                  # Spécification Architecture Technique (Source de Vérité)
```

---

## 8. Liste Finale des Dépendances Backend (`requirements.txt`)

```text
# Prérequis : Python >= 3.11, < 3.13 (Recommandé : Python 3.12)
# NOTE : google-genai v3+ requiert Python 3.11+.

# --- Framework Web, ASGI & Asynchrone ---
fastapi>=0.115.0
uvicorn[standard]>=0.30.0
websockets>=12.0
pydantic>=2.8.2
pydantic-settings>=2.4.0
aiofiles>=24.1.0

# --- File IPC & Pont Concurrence Asynchrone ---
janus>=1.0.0

# --- Moteur d'Extraction Audio & Inférence IA ---
faster-whisper>=1.0.3
ctranslate2>=4.4.0

# --- Moteur d'Ingestion Vidéo ---
yt-dlp>=2024.8.6

# --- Moteur d'Analyse Visuelle, Matrices & Couleurs ---
# NOTE CRITIQUE : numpy est borné <2.0 pour compatibilité stricte C-API avec opencv et ctranslate2
numpy>=1.26.4,<2.0
opencv-python-headless>=4.10.0.84
scipy>=1.13.1,<1.15.0

# --- Synthèse IA Multimodale (Frames & Résumé Créatif) ---
# NOTE SDK : google-genai v3+ (v3.3.0 stable, nov 2026). Ne JAMAIS utiliser l'ancien SDK google-generativeai.
google-genai>=3.3.0,<4.0.0

# --- Utilitaires Système & Traitement Multipart ---
python-multipart>=0.0.9
```
