# Blueprint : AnalysisProgressBar

## 1. Objectif
Afficher en temps réel la progression des 7 étapes du pipeline d'analyse vidéo via WebSocket (`/api/v1/ws/jobs/{job_id}`), en gérant la reconnexion automatique, le saut de téléchargement pour les fichiers locaux (`source === "upload"`) et les états finaux `COMPLETED` / `FAILED`.

---

## 2. Wireframe ASCII (5 états)

### État 1 — Initial (`connecting`, toutes étapes `pending`)
```text
+----------------------------------------------------------------------+
|  Analyse en cours                              job #4bfc233c         |
|  Connexion au suivi temps réel...                                    |
+----------------------------------------------------------------------+
|  (o)  File d'attente                                                 |
|  (o)  Téléchargement                       yt-dlp                    |
|  (o)  Extraction audio                     ffmpeg · WAV 16 kHz       |
|  (o)  Transcription                        Whisper word-level        |
|  (o)  Analyse visuelle                     OpenCV scènes & palettes  |
|  (o)  Analyse du mouvement                 Farnebäck optical flow    |
|  (o)  Synthèse multimodale                 Gemini multimodal         |
+----------------------------------------------------------------------+
```

### État 2 — En cours (`in_progress`, 1 étape `running`, précédentes `completed`)
```text
+----------------------------------------------------------------------+
|  Analyse en cours                              job #4bfc233c         |
+----------------------------------------------------------------------+
|  [✓]  File d'attente                                          0,2 s  |
|  [✓]  Téléchargement                       yt-dlp             3,4 s  |
|  [✓]  Extraction audio                     ffmpeg · WAV 16 kHz 1,1 s |
|  [*]  Transcription                        Whisper word-level        |
|       [░░░░▓▓▓▓▓▓▓░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░]   |  <- translateX shimmer
|  (o)  Analyse visuelle                     OpenCV scènes & palettes  |
|  (o)  Analyse du mouvement                 Farnebäck optical flow    |
|  (o)  Synthèse multimodale                 Gemini multimodal         |
+----------------------------------------------------------------------+
```

### État 3 — En cours avec skip (`source === "upload"`, `DOWNLOADING` ignoré)
```text
+----------------------------------------------------------------------+
|  Analyse en cours                              job #a91e04b2         |
+----------------------------------------------------------------------+
|  [✓]  File d'attente                                          0,1 s  |
|  [-]  Téléchargement                       ignoré (fichier local)    |
|  [*]  Extraction audio                     ffmpeg · WAV 16 kHz        |
|       [░░░░▓▓▓▓▓▓▓░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░]   |
|  (o)  Transcription                        Whisper word-level        |
|  (o)  Analyse visuelle                     OpenCV scènes & palettes  |
|  (o)  Analyse du mouvement                 Farnebäck optical flow    |
|  (o)  Synthèse multimodale                 Gemini multimodal         |
+----------------------------------------------------------------------+
```

### État 4 — Terminé (`completed`, toutes étapes ✓ + CTA résultats)
```text
+----------------------------------------------------------------------+
|  Analyse terminée                              job #4bfc233c         |
+----------------------------------------------------------------------+
|  [✓]  File d'attente                                          0,2 s  |
|  [✓]  Téléchargement                       yt-dlp             3,4 s  |
|  [✓]  Extraction audio                     ffmpeg · WAV 16 kHz 1,1 s |
|  [✓]  Transcription                        Whisper word-level 6,8 s  |
|  [✓]  Analyse visuelle                     OpenCV scènes      4,2 s  |
|  [✓]  Analyse du mouvement                 Farnebäck flow     3,9 s  |
|  [✓]  Synthèse multimodale                 Gemini multimodal  5,1 s  |
+----------------------------------------------------------------------+
|  ✓ Analyse terminée. Les résultats sont prêts.  [ Voir les résultats ]|
+----------------------------------------------------------------------+
```

### État 5 — Échec (`failed`, 1 étape en erreur + Nielsen 3 temps + Réessayer)
```text
+----------------------------------------------------------------------+
|  Échec de l'analyse                            job #4bfc233c         |
+----------------------------------------------------------------------+
|  [✓]  File d'attente                                          0,2 s  |
|  [!]  Téléchargement                       yt-dlp                    |
|  (o)  Extraction audio                     ffmpeg · WAV 16 kHz       |
|  (o)  Transcription                        Whisper word-level        |
|  (o)  Analyse visuelle                     OpenCV scènes & palettes  |
|  (o)  Analyse du mouvement                 Farnebäck optical flow    |
|  (o)  Synthèse multimodale                 Gemini multimodal         |
+----------------------------------------------------------------------+
|  ! Impossible de récupérer la vidéo. La plateforme a refusé l'accès  |
|    ou le média est privé. Vérifiez le lien puis réessayez.           |
|                                                       [ Réessayer ]  |
+----------------------------------------------------------------------+
```

---

## 3. Structure du composant

1. **Container principal** : carte `w-full max-w-[720px] rounded-lg bg-surface-card border border-border p-5 shadow-[var(--shadow-card)]` (`role="region"`, `aria-label="Progression de l'analyse"`).
2. **Header** :
   - Titre dynamique (`Analyse en cours`, `Analyse terminée`, `Échec de l'analyse`).
   - Identifiant `job_id` tronqué (`job #4bfc233c`, `font-mono text-xs text-ink-muted tabular-nums`).
   - Bandeau d'état temps réel si `connecting` ou `disconnected` (`Connexion au suivi temps réel...` / `Connexion perdue. Reconnexion automatique...`).
   - *(Note backend : l'API FastAPI actuelle ne propose pas d'endpoint d'annulation d'un job en cours d'exécution ; aucun bouton Annuler factice n'est affiché.)*
3. **Liste verticale des 7 étapes** (`role="list"`) :
   Ordres exacts mappés sur les statuts backend :
   1. `QUEUED` → **File d'attente**
   2. `DOWNLOADING` → **Téléchargement** (sous-label `yt-dlp`, ou `ignoré (fichier local)` si `source === "upload"`)
   3. `EXTRACTING_AUDIO` → **Extraction audio** (sous-label `ffmpeg · WAV 16 kHz`)
   4. `TRANSCRIBING` → **Transcription** (sous-label `Whisper word-level`)
   5. `EXTRACTING_FRAMES` → **Analyse visuelle** (sous-label `OpenCV scènes & palettes`)
   6. `ANALYZING_MOTION` → **Analyse du mouvement** (sous-label `Farnebäck optical flow`)
   7. `SYNTHESIZING` → **Synthèse multimodale** (sous-label `Gemini multimodal`)
   *(L'état `COMPLETED` marque toutes les étapes précédentes comme `completed` et active le footer de succès.)*

   Chaque ligne (`role="listitem"`) contient :
   - **Icône de statut** (`aria-hidden="true"`) + texte `sr-only` (`En attente`, `En cours`, `Terminé`, `Erreur`, `Ignoré`) :
     - `pending` → `Circle`
     - `running` → `Loader2` (rotation continue)
     - `completed` → `CheckCircle2`
     - `failed` → `AlertCircle`
     - `skipped` → `MinusCircle`
   - **Label principal** + **sous-label technique** optionnel.
   - **Durée** à droite (`font-mono text-xs text-ink-secondary tabular-nums`, ex. `2,3 s`). La durée d'une étape est calculée côté client (diff entre `running` et `completed`). Si le WebSocket déconnecte pendant l'étape, le fallback est `—` (inconnu). Si la durée est `< 1s`, afficher `0,X s`. Arrondir à 1 décimale.
   - **Barre de progression indéterminée** sous l'étape `running` (piste `bg-surface-base`, indicateur `bg-primary` animé par `transform: translateX(...)`).
4. **Zone d'erreur** (`failed`) : affichée uniquement si `FAILED`, avec message Nielsen 3 temps et bouton `Réessayer`.
5. **Footer résultats** (`completed`) : affiché uniquement si `COMPLETED`, avec confirmation et CTA `Voir les résultats`.

---

## 4. États détaillés

### Par étape (statut de ligne)
1. **`pending`** :
   - Déclencheur : état initial avant que l'étape ne démarre.
   - Apparence : icône `Circle` (`text-ink-muted`), label `text-ink-muted`, opacité `opacity-60`.
   - Animation : état statique.
   - Texte : label de l'étape + sous-label technique.
2. **`running`** :
   - Déclencheur : `JOB_STATE` / `JOB_PROGRESS` avec `status === <STEP>`.
   - Apparence : conteneur légèrement mis en avant (`bg-primary/15` halo discret sur la pastille d'icône), `Loader2` (`text-primary`), label `text-ink-primary font-medium`, barre indéterminée dessous.
   - Animation : rotation `Loader2` `900ms linear infinite`, swap icône `opacity + scale(0.8 -> 1)` `200ms`, shimmer barre via `transform: translateX(...)`.
   - Texte : label + sous-label + `sr-only` `En cours`.
3. **`completed`** :
   - Déclencheur : le pipeline passe à l'étape suivante ou à `COMPLETED`.
   - Apparence : icône `CheckCircle2` (`text-primary`), label `text-ink-primary`, durée à droite (`text-ink-secondary font-mono tabular-nums`).
   - Animation : swap icône `opacity + scale(0.8 -> 1)` `200ms`, fade-in du label de durée `150ms`.
   - Texte : ex. `2,3 s`.
4. **`failed`** :
   - Déclencheur : événement `JOB_FAILED` ou `status === 'FAILED'` sur l'étape active.
   - Apparence : icône `AlertCircle` (`text-status-error`), label `text-status-error font-medium`.
   - Animation : fade-in + `translateY(-4px -> 0)` `200ms` sur le bloc d'erreur global.
   - Texte : le message d'erreur affiché est `mapBackendError(payload.error)` — **JAMAIS** le `payload.error` brut.

### Mapping erreurs backend → Nielsen 3 temps

Créer `frontend/src/lib/errorMapping.ts` avec la fonction :

```ts
export function mapBackendError(rawError: string): string {
  const lower = rawError.toLowerCase();

  if (lower.includes('yt-dlp') || lower.includes('download')) {
    return "Impossible de récupérer la vidéo. La plateforme a refusé l'accès ou le média est privé. Vérifiez le lien puis réessayez.";
  }
  if (lower.includes('ffmpeg') || lower.includes('audio')) {
    return "Impossible d'extraire la piste audio. Le fichier est peut-être corrompu ou ne contient pas d'audio. Essayez une autre vidéo.";
  }
  if (lower.includes('whisper') || lower.includes('transcri')) {
    return "Impossible de transcrire l'audio. La piste audio est peut-être absente ou de qualité insuffisante. Vérifiez que la vidéo contient de la parole.";
  }
  if (lower.includes('opencv') || lower.includes('frame')) {
    return "Impossible d'analyser les images de la vidéo. Le codec est peut-être non supporté. Essayez un format MP4 standard.";
  }
  if (lower.includes('gemini') || lower.includes('quota') || lower.includes('api')) {
    return "La synthèse IA a échoué. Le quota de l'API Gemini est peut-être épuisé. Vous pouvez relancer l'analyse ou vérifier la clé API.";
  }
  if (lower.includes('timeout') || lower.includes('timed out')) {
    return "Le traitement a dépassé le temps imparti. La vidéo est peut-être trop longue ou le serveur surchargé. Réessayez dans quelques instants.";
  }
  return "L'analyse a été interrompue. Une erreur technique est survenue. Vérifiez la vidéo source puis cliquez sur Réessayer.";
}
```
5. **`skipped`** :
   - Déclencheur : `payload.source === 'upload'` (pour l'étape `DOWNLOADING`) ou saut direct de `QUEUED` à `EXTRACTING_AUDIO`.
   - Apparence : icône `MinusCircle` (`text-ink-muted`), texte `text-ink-muted`, opacité `opacity-70`.
   - Animation : transition `opacity` `150ms`.
   - Texte : sous-label `ignoré (fichier local)`.

### Par état global
1. **`connecting`** : WebSocket en cours d'ouverture. Affiche `Connexion au suivi temps réel...` (spinner visible uniquement après `150ms` anti-flicker).
2. **`in_progress`** : WebSocket ouvert, étapes mises à jour en temps réel sur `JOB_STATE` / `JOB_PROGRESS` / `JOB_QUEUED`.
3. **`completed`** : `status === 'COMPLETED'`. Toutes les étapes non ignorées passent en `completed`. Affiche `Analyse terminée. Les résultats sont prêts.` + CTA `Voir les résultats`.
4. **`failed`** : `status === 'FAILED'` ou `JOB_FAILED`. Affiche le détail d'erreur structuré Nielsen 3 temps + CTA `Réessayer`.
5. **`disconnected`** : fermeture inattendue du WebSocket avant `COMPLETED`/`FAILED`. Affiche `Connexion perdue. Reconnexion automatique...` (`text-status-warning`) et relance la connexion avec backoff exponentiel.

---

## 5. Textes exacts (ton éditorial `quality-charter.md`)

- **Titres header** : `Analyse en cours` · `Analyse terminée` · `Échec de l'analyse`
- **Labels des 7 étapes** :
  1. `File d'attente`
  2. `Téléchargement` *(sous-label : `yt-dlp` ou `ignoré (fichier local)`)*
  3. `Extraction audio` *(sous-label : `ffmpeg · WAV 16 kHz`)*
  4. `Transcription` *(sous-label : `Whisper word-level`)*
  5. `Analyse visuelle` *(sous-label : `OpenCV scènes & palettes`)*
  6. `Analyse du mouvement` *(sous-label : `Farnebäck optical flow`)*
  7. `Synthèse multimodale` *(sous-label : `Gemini multimodal`)*
- **Message connecting** : `Connexion au suivi temps réel...`
- **Message connexion lente (> 10s)** : `Connexion lente. Nouvelle tentative de suivi en cours...`
- **Message disconnected** : `Connexion perdue. Reconnexion automatique...`
- **Message completed** : `Analyse terminée. Les résultats sont prêts.`
- **CTA completed** : `Voir les résultats`
- **Message failed (Nielsen 3 temps)** :
  - Générique / avec détail backend : `L'analyse a été interrompue. {raison_sans_jargon} Vérifiez la vidéo source puis cliquez sur Réessayer.`
  - Job introuvable (`close code 4004`) : `Session d'analyse introuvable. Ce traitement a expiré ou n'existe plus. Lancez une nouvelle analyse.`
- **CTA failed** : `Réessayer`

*(Zéro point d'exclamation, zéro emoji, zéro formulation marketing.)*

---

## 6. Animations

| Élément | Durée | Easing | Propriétés animées | Détail |
|---|---|---|---|---|
| Swap icône (`pending` → `running` → `completed`) | `200ms` | `cubic-bezier(0.23, 1, 0.32, 1)` | `transform, opacity, color` | `scale(0.8)` → `scale(1)` + `opacity: 0` → `1` |
| Spinner `Loader2` (`running`) | `900ms` | `linear` (infinite) | `transform` | `rotate(0deg)` → `rotate(360deg)` |
| Label durée (`completed`) | `150ms` | `cubic-bezier(0.23, 1, 0.32, 1)` | `opacity` | Fade-in à l'apparition |
| Barre indéterminée (`running`) | `1400ms` | `cubic-bezier(0.23, 1, 0.32, 1)` (infinite) | `transform` | `translateX(-100%)` → `translateX(200%)` dans un conteneur `overflow-hidden` (**jamais `width` ni `left`**) |
| Message `completed` / `failed` | `200ms` | `cubic-bezier(0.23, 1, 0.32, 1)` | `transform, opacity` | `translateY(-4px)` → `translateY(0)`, `opacity: 0` → `1` |

Respect strict de `@media (prefers-reduced-motion: reduce)`.

---

## 7. Tokens utilisés (light + dark)

- **Surfaces** : `bg-surface-card` (conteneur), `bg-surface-base` (piste barre / zones internes), `bg-primary/15` (halo pastille étape `running`)
- **Bordures** : `border-border`, `border-border-subtle`, `border-status-error`, `border-status-success`
- **Textes** : `text-ink-primary` (étapes actives/complétées), `text-ink-secondary` (durées, sous-labels), `text-ink-muted` (étapes `pending`/`skipped`)
- **Accents & États** : `text-primary`, `bg-primary`, `text-[var(--color-text-on-primary)]`, `text-status-error`, `text-status-warning`, `text-status-success`
- **Ombres & Focus** : `shadow-[var(--shadow-card)]`, `.focus-ring` (`--focus-ring`)

---

## 8. Accessibilité

- **Conteneur** : `role="region"`, `aria-label="Progression de l'analyse"`.
- **Liste des étapes** : `role="list"` contenant 7 éléments `role="listitem"`.
- **Icônes de statut** : `aria-hidden="true"`, doublées d'un `<span className="sr-only">` (`En attente`, `En cours`, `Terminé`, `Erreur`, `Ignoré`).
- **Annonces** :
  - Zone statut global (changement d'étape, `connecting`, `disconnected`, `completed`) : `role="status"` + `aria-live="polite"`.
  - Zone erreur (`FAILED` ou `4004`) : `role="alert"` (sans `aria-live="polite"` redondant).
- **Progression** : `role="progressbar"` avec `aria-label="Étape en cours"` (et `aria-valuenow` si pourcentage disponible ; indéterminée sans `aria-valuenow` sinon).
- **Navigation clavier** : CTA `Voir les résultats` et `Réessayer` focusables avec `.focus-ring` (`outline` visible ≥ 3:1).

---

## 9. Cas limites

1. **WebSocket muet > 10s** : timer `10 000 ms` déclenche le message `Connexion lente. Nouvelle tentative de suivi en cours...` et réinitialise la connexion.
2. **WebSocket déconnecté avant fin** : reconnexion automatique avec backoff exponentiel + jitter (`1s, 2s, 4s, 5s max`, inspiré de `realtime-websocket-sse.md`) + heartbeat `"PING"` toutes les `25s` attendant `{"event": "PONG"}`.
3. **Job introuvable (`close code 4004`)** : stoppe la reconnexion automatique (pas de boucle infinie) et affiche l'erreur Nielsen + bouton retour/nouvelle analyse.
4. **Job `FAILED`** : affiche le message `payload.error` formaté selon Nielsen 3 temps + CTA `Réessayer`.
5. **Job `upload` (`DOWNLOADING` skipped)** : dès réception de `JOB_STATE` avec `payload.source === 'upload'`, `DOWNLOADING` passe immédiatement en `skipped` (`MinusCircle`, `ignoré (fichier local)`).
6. **Changement de thème pendant l'analyse** : aucun démontage ni reconnexion WebSocket lors de la bascule `dark` ↔ `light`.
7. **Fermeture / réouverture d'onglet** : persistance de `activeJobId` dans `localStorage` (`videalithe-active-job`) tant que le job n'est ni `COMPLETED` ni `FAILED`, afin de reprendre le WebSocket au rechargement.
8. **Job déjà `COMPLETED` à la connexion** : le message initial `JOB_STATE` fait passer immédiatement toutes les étapes applicables à `completed` et affiche le footer `Voir les résultats`.
9. **Plusieurs jobs simultanés** : hors périmètre v1 (1 seul job actif à la fois ; noté pour V2).
10. **Cleanup WebSocket explicite (obligatoire dans 3 cas)** : exécuter `clearInterval` (heartbeat) + `clearTimeout` (reconnexion / silence 10s) + fermeture propre du socket :
    - Sur code de fermeture `4004` (job introuvable)
    - Sur réception d'un état terminal (`COMPLETED` ou `FAILED`)
    - Au démontage du composant (`return () => cleanup()` du `useEffect`)
    *(Évite de maintenir un heartbeat ou une connexion morte ouverte après la fin du job.)*

---

## 10. Inspirations (depuis le skill & backend)

- `states/ui-states-management.md` : anti-flicker `150ms`, distinction progress déterminé vs indéterminé.
- `realtime/realtime-websocket-sse.md` : heartbeat `25 000 ms` (`PING` / `PONG`), reconnexion exponentielle avec jitter (`1s` → `5s max`).
- `ux-writing/jakob-nielsen-errors.md` : erreurs en 3 temps avec action de sortie.
- `ui-craft/emil-motion.md` : `cubic-bezier(0.23, 1, 0.32, 1)`, animations GPU uniquement (`transform`, `opacity`, `color` — aucun `width`/`left`).
- `accessibility/wcag-checklist.md` : `role="region"`, `role="list"`, `role="status"`, `role="alert"`, `sr-only`, focus visible.
- Backend Vidéalithe (`backend/app/api/v1/websocket.py`, `backend/app/services/job_runner.py`) : événements `JOB_STATE`, `JOB_QUEUED`, `JOB_PROGRESS`, `JOB_FAILED`, `PONG` et code de fermeture `4004`.
