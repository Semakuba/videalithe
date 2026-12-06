# Démarrage rapide — Vidéalithe

Guide d'installation pas à pas, avec les pièges réels rencontrés en développement et leurs solutions.

---

## 1. Prérequis système

### Python 3.12.10 (⚠️ version spécifique)

- **Pourquoi pas Python 3.13 ?** NumPy 1.26.4 (dont dépendent `faster-whisper` et `ctranslate2` pour la compatibilité binaire C-API) ne dispose pas de wheel précompilé pour Python 3.13. `pip install` tenterait de compiler NumPy depuis les sources, ce qui échoue souvent sur Windows sans l'outillage lourd Visual Studio C++ Build Tools.
- **Pourquoi pas Python 3.12.8 ?** En août 2025, la Python Software Foundation a révoqué les certificats de signature Windows utilisés pour 3.12.8 et 3.13.1 suite à une mesure de sécurité. L'installateur officiel est bloqué par Windows SmartScreen avec le message *"Un certificat a été expressément révoqué par son créateur"*. Cette révocation est irréversible.
- **Version recommandée :** **Python 3.12.10** (dernière version stable 3.12 avec installateur signé valide).

> Téléchargement officiel : [Python 3.12.10 Windows 64-bit](https://www.python.org/downloads/release/python-31210/)

### FFmpeg 6.0+

FFmpeg est indispensable pour `yt-dlp` (fusion des flux vidéo et audio séparés) et pour le pipeline Vidéalithe (extraction audio WAV 16kHz mono).

- **Installation Windows :**
  1. Télécharger la release "full" depuis [gyan.dev/ffmpeg/builds](https://www.gyan.dev/ffmpeg/builds/).
  2. Extraire l'archive (par exemple dans `C:\ffmpeg\`).
  3. Ajouter `C:\ffmpeg\bin` à la variable d'environnement `PATH` du système.
- **Vérification en terminal :**
  ```powershell
  ffmpeg -version
  ```
  *(La sortie doit afficher FFmpeg version 6.x ou 7.x).*

### Git
Assurez-vous que Git est installé pour cloner le projet :
```powershell
git --version
```

---

## 2. Installation pas à pas

### Étape 1 : Cloner le dépôt
```bash
git clone <repo-url> videalithe
cd videalithe
```

### Étape 2 : Créer et activer l'environnement virtuel
L'environnement virtuel doit être créé spécifiquement dans le sous-dossier `backend/` :
```powershell
cd backend
python -m venv .venv

# Activation sous Windows PowerShell :
.venv\Scripts\activate

# (Sous Linux/macOS : source .venv/bin/activate)
```

### Étape 3 : Installer les dépendances
```powershell
pip install -r requirements.txt
```

> **Piège de version APScheduler :** Le projet requiert `apscheduler>=3.10.4,<4.0.0`. La version 4.x casse l'API de `BackgroundScheduler`. C'est verrouillé dans `requirements.txt`.

### Étape 4 : Configurer le fichier d'environnement
Copiez le modèle et ajustez vos paramètres :
```powershell
copy .env.example .env
# (Sous Linux/macOS : cp .env.example .env)
```

---

## 3. Pièges de configuration (.env)

### Piège 1 : Format JSON array obligatoire pour `CORS_ORIGINS`
`pydantic-settings` ne parse pas les chaînes séparées par des virgules pour les listes.
- ❌ **Incorrect :** `CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173`
- ✅ **Correct :** `CORS_ORIGINS=["http://localhost:5173","http://127.0.0.1:5173"]`

### Piège 2 : Clé Gemini vide vs faux placeholder
Le code vérifie la présence d'une vraie clé pour désactiver gracieusement la synthèse multimodale si aucune clé n'est fournie.
- ❌ **Incorrect :** `GEMINI_API_KEY=AIzaSyYourGeminiApiKeyHere` *(le préfixe `AIzaSy` ressemble à une vraie clé et provoque une erreur 400 Google)*.
- ✅ **Correct :** `GEMINI_API_KEY=` *(laisser strictement vide si vous n'avez pas de clé Google AI Studio)*.

---

## 4. Lancement du serveur et pièges d'exécution

### Commande de démarrage recommandée

Depuis la racine du projet :
```powershell
.\backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
```
Ou en se plaçant dans le dossier `backend` avec le venv activé :
```powershell
cd backend
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### Piège 3 : `ModuleNotFoundError: No module named 'app'`
Si vous lancez `uvicorn app.main:app` depuis la racine de `videalithe/` sans l'argument `--app-dir backend`, Python cherche un module `app` à la racine et échoue immédiatement. Toujours spécifier `--app-dir backend` ou se déplacer dans `backend/`.

### Piège 4 : Redirection 307 sur `/api/v1/jobs`
FastAPI redirige automatiquement par défaut avec un code HTTP 307 les routes avec trailing slash. L'endpoint est défini avec `@router.post("")` pour que l'URL `POST /api/v1/jobs` fonctionne directement sans redirection.

---

## 5. Pièges moteur yt-dlp & Ingestion vidéo

### Piège 5 : `AssertionError` avec l'impersonation Chrome
Dans `yt-dlp` (versions fin 2024+ / 2026), passer directement la chaîne `"chrome"` dans `ydl_opts["impersonate"]` lève une exception interne `AssertionError: is_supported_target`.
- ✅ **Solution implémentée :** Le code convertit l'empreinte via l'objet dédié :
  ```python
  from yt_dlp.networking.impersonate import ImpersonateTarget
  impersonate_target = ImpersonateTarget.from_str("chrome")
  ```

### Piège 6 : Blocage IP TikTok
TikTok bloque les requêtes automatisées standard. Pour télécharger sans compte ni cookies :
- `curl_cffi` doit être installé (`yt-dlp[curl-cffi]`).
- L'API mobile TikTok doit être forcée via `extractor_args`:
  ```python
  "extractor_args": {
      "tiktok": {"app_info": ["1180"]},
  }
  ```

### Piège 7 : Formats YouTube obsolètes
Le filtre classique `format: "best[ext=mp4]/best"` échoue sur de nombreuses vidéos YouTube récentes qui ne sont servies qu'en WebM / VP9 / AV1.
- ✅ **Solution implémentée :**
  ```python
  "format": "bv*+ba/b",
  "merge_output_format": "mp4",
  ```
  FFmpeg fusionne ensuite automatiquement les flux dans un conteneur MP4 final.

---

## 6. Pièges concurrence asynchrone & Cycle de vie

### Piège 8 : `asyncio.Lock` n'est PAS thread-safe
Le téléchargement `yt-dlp` est bloquant et doit être exécuté dans un thread OS via `asyncio.to_thread`.
- ⚠️ **Règle vitale :** La fonction exécutée dans le thread (`_download_video`) ne doit **JAMAIS** acquérir `asyncio.Lock` ni écrire directement dans le dictionnaire `_JOBS_STORE`.
- ✅ **Pattern utilisé :** `_download_video` retourne un tuple `(file_path, title)`, et la coroutine `run_job` effectue les mutations dans la boucle d'événements sous protection `async with lock:`.

### Piège 9 : Garbage Collection silencieux sur `asyncio.create_task`
`asyncio.create_task()` ne conserve qu'une référence faible vers les coroutines en cours d'exécution. Sans précaution, le Garbage Collector de Python peut détruire silencieusement une tâche de fond en cours de traitement.
- ✅ **Solution implémentée :** Ancrage dans un ensemble global `_BACKGROUND_TASKS: set[asyncio.Task] = set()` avec désenregistrement automatique à la fin : `task.add_done_callback(_BACKGROUND_TASKS.discard)`.

### Piège 10 : Fonctions synchrones obligatoires pour `BackgroundScheduler`
Le scheduler hebdomadaire de mise à jour `yt-dlp` s'exécute dans un thread OS via `BackgroundScheduler`.
- ⚠️ Ne pas lui passer de fonction asynchrone (`async def`). Le callback doit être une fonction synchrone standard (`def run_weekly_update():`).

---

## 7. Test de validation de bout en bout

Une fois le serveur démarré :

### 1. Vérifier la santé du backend
```bash
curl http://127.0.0.1:8000/health
```
Réponse attendue :
```json
{"status":"ok","project":"Vidéalithe API","version":"0.1.0"}
```

### 2. Lancer un job d'ingestion réel (TikTok)
```bash
curl -X POST "http://127.0.0.1:8000/api/v1/jobs" \
  -H "Content-Type: application/json" \
  -d '{"url": "https://www.tiktok.com/@scout2015/video/6718335390845095173"}'
```
Réponse immédiate : `202 Accepted` avec un `job_id`.

### 3. Suivre l'état du job jusqu'au statut COMPLETED
```bash
curl "http://127.0.0.1:8000/api/v1/jobs/<JOB_ID>"
```
Le fichier téléchargé est stocké dans `backend/storage/temp/<titre>_<job_id>.mp4`.

### 4. Vérifier la mise à jour yt-dlp (Endpoint Admin)
```bash
curl -X POST "http://127.0.0.1:8000/api/v1/admin/update-ytdlp"
```
Réponse attendue :
```json
{"updated":false,"reason":"already_latest","version":"2026.10.26"}
```
