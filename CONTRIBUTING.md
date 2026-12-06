# Contribuer à Vidéalithe

Merci de votre intérêt ! Ce document décrit comment contribuer efficacement au projet Vidéalithe.

## Statut actuel

Vidéalithe est en **phase alpha (0.1.0)**. Le projet est actuellement piloté par son auteur principal. Les pull requests externes ne sont **pas encore acceptées** (l'architecture du pipeline est en évolution rapide). Les **issues** sont en revanche vivement encouragées et bienvenues pour signaler des anomalies ou suggérer des fonctionnalités.

## Signaler un bug

Avant d'ouvrir une issue, vérifiez que le problème n'a pas déjà été répertorié. Ouvrez ensuite une issue avec les éléments suivants :
- **Titre** : `[BUG] Description courte et explicite`
- **Environnement** : Système d'exploitation (Windows, Linux, macOS), version exacte de Python (`python --version`, doit être 3.12.x)
- **Étapes de reproduction** : Commandes et URLs exactes permettant de reproduire le comportement
- **Comportement attendu vs observé** : Ce qui aurait dû se passer versus ce qui s'est produit
- **Logs pertinents** : Extraits ciblés de la console uvicorn ou de yt-dlp (évitez de coller un buffer complet non filtré)

## Proposer une feature

Pour soumettre une suggestion ou une amélioration architecturale :
- **Titre** : `[FEATURE] Description courte`
- **Cas d'usage concret** : Quel problème créateur / motion design cette fonctionnalité résout-elle ?
- **Proposition d'implémentation** : Idée technique, bibliothèque envisagée ou intégration d'API (facultatif)

## Environnement de développement

### Prérequis
- **Python 3.12.x** (⚠️ Voir le README : pas de Python 3.13 en raison de l'incompatibilité binaire `numpy<2.0`, et éviter Python 3.12.8 dont le certificat d'installation Windows a été révoqué)
- **FFmpeg 6.0+** accessible dans la variable d'environnement `PATH`
- **Git**

### Setup local
```bash
# Cloner le dépôt
git clone <repo-url> videalithe
cd videalithe/backend

# Créer et activer l'environnement virtuel
python -m venv .venv

# Windows PowerShell :
.venv\Scripts\activate
# Linux/macOS :
# source .venv/bin/activate

# Installer les dépendances backend
pip install -r requirements.txt

# Initialiser le fichier d'environnement
copy .env.example .env
# (Linux/macOS : cp .env.example .env)
```

### Lancement du serveur de développement
```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
La documentation OpenAPI interactive est accessible sur `http://127.0.0.1:8000/docs`.

### Exécution des tests
```bash
# Lancer les tests d'ingestion yt-dlp
python tests/test_pipeline_ytdlp.py
```

## Conventions de code

- **Typage moderne** : Python 3.12+ avec type hints systématiques (`str | None`, `list[str]`, `tuple[str, str]`). Ne pas utiliser les anciens types dépréciés de `typing` (`Optional`, `Union`, `List`).
- **Validation des données** : Modèles Pydantic v2 stricts, avec validateurs de champs défensifs (ex : protection SSRF sur les URLs).
- **Architecture asynchrone non-bloquante** :
  - Déléguer systématiquement les traitements synchrones lourds (téléchargement yt-dlp, encodage FFmpeg, inférence CTranslate2) à un thread dédié via `asyncio.to_thread`.
  - Ne jamais acquérir un `asyncio.Lock` ni muter un store asyncio depuis un thread secondaire synchrone.
  - Protéger les tâches de fond asynchrones lancées sans `await` immédiat contre le Garbage Collector via un registre `set` global (`_BACKGROUND_TASKS`) avec `add_done_callback(set.discard)`.
- **Format des commits** : Respecter la convention [Conventional Commits](https://www.conventionalcommits.org/) :
  - `feat:` nouvelle fonctionnalité
  - `fix:` correction de bug
  - `docs:` documentation
  - `test:` ajout ou refactorisation de tests
  - `chore:` maintenance, outillage ou dépendances
