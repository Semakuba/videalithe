# Blueprint : UploadTab

## 1. Objectif
Permettre à l'utilisateur de déposer ou sélectionner un fichier vidéo local (`.mp4`, `.mov`, `.webm`, `.mkv`, `.avi`, jusqu'à 500 Mo) et de l'envoyer par streaming vers `POST /api/v1/jobs/upload` avec validation client immédiate et suivi de progression temps réel, sans passer par `yt-dlp`.

---

## 2. Wireframe ASCII

### État `idle` (drop zone vide)
```text
+----------------------------------------------------------------------+
|  [ URL ]  [• Upload ]                                               |
+----------------------------------------------------------------------+
|                                                                      |
|                         [ Icône Upload ]                             |
|                                                                      |
|                       Déposez votre vidéo                            |
|               ou cliquez pour parcourir vos fichiers                 |
|                                                                      |
|                  [ FolderOpen  Parcourir ]                           |
|                                                                      |
|              MP4, MOV, WebM, MKV, AVI · 500 Mo max                   |
|                                                                      |
+----------------------------------------------------------------------+
```

### État `drag-over` (fichier en survol valide)
```text
+----------------------------------------------------------------------+
|  [ URL ]  [• Upload ]                                               |
+======================================================================+  <- border-primary, bg-surface-hover
|                                                                      |
|                       [ Icône Upload (teal) ]                        |
|                                                                      |
|                  Relâchez pour déposer la vidéo                      |
|              MP4, MOV, WebM, MKV, AVI · 500 Mo max                   |
|                                                                      |
+======================================================================+
```

### État `selected` (fichier validé prêt à analyser)
```text
+----------------------------------------------------------------------+
|  [ URL ]  [• Upload ]                                               |
+----------------------------------------------------------------------+
|  +----------------------------------------------------------------+  |
|  | [FileVideo]  rush_interview_final.mp4            42,8 Mo   [X] |  |
|  +----------------------------------------------------------------+  |
|                                                                      |
|  MP4, MOV, WebM, MKV, AVI · 500 Mo max          [   Analyser   ]     |
+----------------------------------------------------------------------+
```

### État `uploading` (transfert HTTP en cours)
```text
+----------------------------------------------------------------------+
|  [ URL ]  [• Upload ]                                               |
+----------------------------------------------------------------------+
|  +----------------------------------------------------------------+  |
|  | [FileVideo]  rush_interview_final.mp4            42,8 Mo       |  |
|  +----------------------------------------------------------------+  |
|                                                                      |
|  Envoi en cours... 42%                               [ Annuler ]     |
|  [████████████████░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░]    |  <- scaleX(0.42), origin-left
+----------------------------------------------------------------------+
```

### État `error` (fichier invalide ou erreur réseau)
```text
+----------------------------------------------------------------------+
|  [ URL ]  [• Upload ]                                               |
+----------------------------------------------------------------------+
|  [ Icône Upload ]   Déposez votre vidéo                              |
|                     ou cliquez pour parcourir vos fichiers           |
|                     [ FolderOpen  Parcourir ]                        |
+----------------------------------------------------------------------+  <- border-status-error
! Format non pris en charge. Le fichier "archive.zip" n'est pas une
  vidéo supportée. Sélectionnez un fichier MP4, MOV, WebM, MKV ou AVI.
  [ Réessayer ]
```

### État `success` (upload terminé, job créé)
```text
+----------------------------------------------------------------------+
|  [ URL ]  [• Upload ]                                               |
+----------------------------------------------------------------------+
|  +----------------------------------------------------------------+  |
|  | [CheckCircle2]  rush_interview_final.mp4         42,8 Mo       |  |
|  +----------------------------------------------------------------+  |
|                                                                      |
|  [██████████████████████████████████████████████████████████████]    |  <- scaleX(1)
+----------------------------------------------------------------------+
✓ Vidéo prête. Lancement de l'analyse...
```

---

## 3. Structure du composant

Sous-éléments contenus dans le `tabpanel` (`id="panel-upload"`, `aria-labelledby="tab-upload"`) :
1. **Drop zone** : conteneur principal `bg-surface-card`, bordure pointillée ou pleine (`border-dashed` en `idle`/`drag-over`, `border-solid` en `selected`/`uploading`), `rounded-lg`, `shadow-[var(--shadow-card)]`, `min-h-[180px]`.
2. **Input file natif** : `<input id="video-file-input" type="file" accept=".mp4,.mov,.webm,.mkv,.avi" hidden />` (déclenché par le `<label htmlFor="video-file-input">` et par `Enter`/`Space` sur la drop zone).
3. **Bouton « Parcourir »** : `<label htmlFor="video-file-input">` stylé comme bouton secondaire (`bg-surface-base`, `border-border`, icône `FolderOpen` 16 px `strokeWidth={1.5}`).
4. **Carte du fichier sélectionné** : ligne récapitulative avec icône `FileVideo`, nom du fichier tronqué (`truncate` + `title`), taille formatée (`Mo` / `Go`, `font-mono tabular-nums`).
5. **Bouton « Annuler »** :
   - En état `selected` : bouton icône `X` (`aria-label="Retirer le fichier sélectionné"`) pour revenir à `idle`.
   - En état `uploading` : bouton texte `Annuler` déclenchant `AbortController.abort()` et revenant à `idle` avec message informatif.
6. **Progress bar d'upload** : piste `bg-surface-base` (`h-1.5 rounded-full overflow-hidden`) contenant une barre `bg-primary` animée exclusivement via `transform: scaleX(progress / 100)` et `transform-origin: left`.
7. **Message d'erreur / succès** : bloc sous la drop zone (`max-w-[65ch]`) avec icône `AlertCircle` (`text-status-error`) ou `CheckCircle2` (`text-status-success`) et action de sortie (`Réessayer` si erreur réseau).
8. **Hint des formats supportés** : texte `text-xs font-mono text-ink-muted` affichant `MP4, MOV, WebM, MKV, AVI · 500 Mo max`.

---

## 4. États détaillés (les 6 obligatoires)

### 1. `idle`
- **Déclencheur** : affichage initial de l'onglet Upload, après clic sur `Annuler`/`X`, ou après `reset()`.
- **Apparence visuelle** : `bg-surface-card`, `border-2 border-dashed border-border`, `shadow-[var(--shadow-card)]`, icône `Upload` (`text-ink-muted`), bouton `Parcourir` (`bg-surface-base border-border hover:bg-surface-hover`).
- **Animation** : transition `150ms cubic-bezier(0.23, 1, 0.32, 1)` sur `border-color` et `background-color` au survol.
- **Texte exact** :
  - Titre : `Déposez votre vidéo`
  - Description : `ou cliquez pour parcourir vos fichiers`
  - Bouton : `Parcourir`
  - Hint : `MP4, MOV, WebM, MKV, AVI · 500 Mo max`

### 2. `drag-over`
- **Déclencheur** : `onDragEnter` / `onDragOver` avec des fichiers au-dessus de la drop zone.
- **Apparence visuelle** :
  - Si fichier potentiellement accepté (ou type non inspectable au drag) : `border-primary`, `bg-surface-hover`, icône `Upload` en `text-primary`.
  - Si type/extension détecté comme non supporté pendant le drag : `border-status-error`, curseur `cursor-not-allowed`.
- **Animation** : durée `150ms`, easing `cubic-bezier(0.23, 1, 0.32, 1)`, propriétés `border-color, background-color`.
- **Texte exact** : `Relâchez pour déposer la vidéo` (ou `Format non pris en charge` si rejet immédiat au drag).

### 3. `selected`
- **Déclencheur** : fichier déposé ou choisi via le file picker et validé côté client (extension dans `[.mp4, .mov, .webm, .mkv, .avi]` et taille `<= 500 Mo`, `> 0 octets`).
- **Apparence visuelle** : `bg-surface-card`, `border border-border`, carte interne `bg-surface-base border border-border-subtle rounded-md` affichant icône `FileVideo` (`text-primary`), nom, taille (`tabular-nums`), bouton `X`, et CTA primaire `Analyser` (`bg-primary text-[var(--color-text-on-primary)]`).
- **Animation** :
  - Drop accepté sur la carte : `scale(0.98) -> scale(1)`, durée `200ms`, easing `cubic-bezier(0.23, 1, 0.32, 1)`, propriété `transform`.
  - Icône fichier sélectionné : `scale(0.95) -> scale(1)` + `opacity: 0 -> 1`, durée `150ms`, easing `cubic-bezier(0.23, 1, 0.32, 1)`, propriétés `transform, opacity`.
- **Texte exact** :
  - Taille formatée via `Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 })` + suffixe Mo/Go (ex. `42,8 Mo` avec virgule française, `1,2 Go` pour les gros fichiers)
  - Hint : `MP4, MOV, WebM, MKV, AVI · 500 Mo max`
  - CTA : `Analyser`

### 4. `uploading`
- **Déclencheur** : clic sur `Analyser` (ou soumission) déclenchant l'envoi streaming `POST /api/v1/jobs/upload` (chunks de 1 Mo / suivi `XMLHttpRequest.upload.onprogress` ou `ReadableStream` avec `AbortController`).
- **Apparence visuelle** : drop zone verrouillée (`cursor-wait`), bouton `Parcourir` masqué/désactivé, carte fichier figée, barre de progression `bg-primary` sur piste `bg-surface-base`, bouton `Annuler` actif (`hover:bg-surface-hover`).
- **Animation** :
  - Barre de progression : `transform: scaleX(progress / 100)` avec `transform-origin: left`, durée `150ms`, easing `cubic-bezier(0.23, 1, 0.32, 1)`, propriété `transform`.
  - Anti-flicker : le pourcentage/indicateur actif s'affiche après `150ms` si la requête dure plus de `150ms`.
- **Texte exact** : `Envoi en cours... 42%` (pourcentage entier dynamique) + bouton `Annuler`.

### 5. `error`
- **Déclencheur** : validation client échouée (extension invalide, taille > 500 Mo, fichier vide) ou échec HTTP/réseau de `POST /api/v1/jobs/upload`.
- **Reset** : si l'utilisateur dépose un nouveau fichier OU clique sur « Parcourir » pendant l'état `error`, l'erreur est effacée et le composant passe en état `selected` avec le nouveau fichier (s'il est valide).
- **Apparence visuelle** : bordure `border-status-error`, message en `text-status-error` (`13px`) sous la drop zone avec icône `AlertCircle` (`16px`) et bouton `Réessayer` si erreur réseau/serveur.
- **Animation** : apparition fade-in + translation (`opacity: 0 -> 1`, `translateY(-4px) -> translateY(0)`), durée `200ms`, easing `cubic-bezier(0.23, 1, 0.32, 1)`, propriétés `transform, opacity`.
- **Texte exact** : messages structurés en 3 temps (Jakob Nielsen), voir section 5.

### 6. `success`
- **Déclencheur** : réponse `202 Accepted` de `POST /api/v1/jobs/upload` retournant `{ job_id }`.
- **Apparence visuelle** : bordure `border-status-success`, barre de progression à `scaleX(1)`, icône `CheckCircle2` (`text-status-success`).
- **Animation** : apparition `opacity: 0 -> 1`, `translateY(-4px) -> translateY(0)`, durée `150ms`, easing `cubic-bezier(0.23, 1, 0.32, 1)`, propriétés `transform, opacity`.
- **Texte exact** : `Vidéo prête. Lancement de l'analyse...`

---

## 5. Textes exacts (ton éditorial `quality-charter.md`)

- **Titre de la drop zone** : `Déposez votre vidéo`
- **Description** : `ou cliquez pour parcourir vos fichiers`
- **Hint formats** : `MP4, MOV, WebM, MKV, AVI · 500 Mo max`
- **Bouton Parcourir** : `Parcourir`
- **Bouton Analyser** : `Analyser`
- **Bouton Annuler** : `Annuler`
- **Uploading** : `Envoi en cours... 42%` *(avec `%` dynamique)*
- **Annulation utilisateur** : `Upload annulé. Déposez un autre fichier pour lancer une analyse.`
- **Success** : `Vidéo prête. Lancement de l'analyse...`
- **Erreur fichier trop volumineux (Nielsen 3 temps)** :
  `Fichier trop volumineux ({taille} Mo). La limite d'importation est fixée à 500 Mo. Compressez la vidéo ou sélectionnez un fichier plus léger.`
- **Erreur extension non supportée (Nielsen 3 temps)** :
  `Format non pris en charge. Le fichier "{nom}" n'utilise pas une extension vidéo reconnue. Sélectionnez un fichier MP4, MOV, WebM, MKV ou AVI.`
- **Erreur plusieurs fichiers déposés (Nielsen 3 temps)** :
  `Plusieurs fichiers sélectionnés. Un seul fichier vidéo peut être analysé à la fois. Le premier fichier valide a été retenu.` *(ou blocage si aucun valide)*
- **Erreur upload réseau / serveur (Nielsen 3 temps)** :
  `Échec de l'envoi vidéo. La connexion avec le serveur d'analyse a été interrompue. Vérifiez votre réseau puis cliquez sur Réessayer.` + bouton `Réessayer`

*(Règle stricte : aucun « Oups », aucun « Boostez », aucun emoji marketing, aucun code technique brut type `413 Payload Too Large`.)*

---

## 6. Animations

| Élément | Durée | Easing | Propriétés animées | Détail |
|---|---|---|---|---|
| Drop zone (`idle` ↔ `drag-over`) | `150ms` | `cubic-bezier(0.23, 1, 0.32, 1)` | `border-color, background-color` | Bordure `border-border` → `border-primary`, fond `bg-surface-hover` |
| Drop accepté (carte fichier) | `200ms` | `cubic-bezier(0.23, 1, 0.32, 1)` | `transform` | `scale(0.98)` → `scale(1)` |
| Icône fichier sélectionné | `150ms` | `cubic-bezier(0.23, 1, 0.32, 1)` | `transform, opacity` | `scale(0.95)` → `scale(1)`, `opacity: 0` → `1` |
| Barre de progression | `150ms` | `cubic-bezier(0.23, 1, 0.32, 1)` | `transform` | `scaleX(progress / 100)` avec `transform-origin: left` (`width` strictement interdit) |
| Message d'erreur / succès | `200ms` / `150ms` | `cubic-bezier(0.23, 1, 0.32, 1)` | `transform, opacity` | `translateY(-4px)` → `translateY(0)`, `opacity: 0` → `1` |
| Boutons interactifs (`:active`) | `100ms` | `cubic-bezier(0.23, 1, 0.32, 1)` | `transform, background-color` | `active:scale-[0.98]` |

Respect strict de `@media (prefers-reduced-motion: reduce)` déjà présent dans `frontend/src/index.css`.

---

## 7. Tokens utilisés (light + dark)

- **Surfaces** : `bg-surface-base`, `bg-surface-card`, `bg-surface-hover`
- **Bordures** : `border-border`, `border-border-subtle`, `border-primary`, `border-status-error`, `border-status-success`
- **Textes** : `text-ink-primary`, `text-ink-secondary`, `text-ink-muted`, `text-[var(--color-text-on-primary)]`
- **Accents & États** : `bg-primary`, `hover:bg-primary-hover`, `text-primary`, `text-status-error`, `text-status-success`
- **Ombres & Focus** : `shadow-[var(--shadow-card)]`, `.focus-ring` (`--focus-ring`)

> **Format nombre** : virgule décimale française (ex. `42,8 Mo`, `50%` sans décimale pour les pourcentages entiers).

---

## 8. Accessibilité

- **Input file** : `<input id="video-file-input" type="file" accept=".mp4,.mov,.webm,.mkv,.avi" hidden />` couplé à un `<label htmlFor="video-file-input">` visible comme bouton (`Parcourir`).
- **Drop zone** : `role="button"`, `tabIndex={0}`, `aria-label="Zone de dépôt de fichier vidéo"`, `aria-disabled={isDisabled ? 'true' : 'false'}`, `aria-busy={uploadState === 'uploading' ? 'true' : 'false'}`.
- **Clavier** : `Enter` ou `Space` sur la drop zone déclenche `fileInputRef.current?.click()` (sauf si `uploading` ou `disabled`). `Escape` retire le fichier sélectionné en état `selected`.
- **Progress bar** : `role="progressbar"`, `aria-valuenow={progress}`, `aria-valuemin={0}`, `aria-valuemax={100}`, `aria-label="Progression de l'envoi vidéo"`.
- **Annonces** :
  - Messages d'erreur : `role="alert"` (sans `aria-live="polite"` redondant, car `role="alert"` implique déjà `assertive`).
  - Statut progression / succès : `role="status"` avec `aria-live="polite"`.
- **Validation pré-upload** : extension et taille (`500 Mo` = `500 * 1024 * 1024` octets) vérifiées côté client AVANT toute requête réseau.
- **Anti-zoom iOS** : `text-base` (`16px`) sur les textes interactifs / contrôles principaux.

---

## 9. Cas limites

1. **Fichier > 500 Mo** : bloqué côté client avant tout envoi vers `/api/v1/jobs/upload`, affichage immédiat de l'erreur Nielsen avec taille exacte du fichier.
2. **Extension non supportée** (ex. `.zip`, `.jpg`, `.exe`) : bloqué côté client avant upload avec liste des 5 extensions valides.
3. **Drag-over d'un fichier non supporté** : si `e.dataTransfer.items[0]` expose un type MIME non vidéo, la drop zone passe en `border-status-error` + `cursor-not-allowed`.
4. **Drag-over / drop de plusieurs fichiers** : seul `files[0]` est pris en compte (les suivants sont ignorés avec notice discrète si > 1 fichier déposé).
5. **Upload interrompu (coupure réseau / timeout / 5xx)** : affichage de l'erreur Nielsen + bouton `Réessayer` permettant de relancer l'envoi du fichier déjà sélectionné sans re-parcourir le disque.
6. **Annulation pendant l'upload** : clic sur `Annuler` appelle `abortController.abort()`, nettoie les timers, réinitialise l'état à `idle` et affiche `Upload annulé. Déposez un autre fichier pour lancer une analyse.`.
7. **Changement de thème (`ThemeToggle`) pendant l'upload** : l'état React (`selectedFile`, `progress`, `uploadState`) et la requête XHR/fetch en cours ne sont pas démontés ni perdus lors du basculement `data-theme`.
8. **Job déjà actif (clic dans URL tab pendant upload ou analyse)** : `activeJobInProgress` désactive l'autre onglet et le bouton `Analyser` pour garantir 1 seul job actif à la fois.
9. **Fichier déjà uploadé (déduplication)** : hors périmètre MVP (noté pour évolution future : redirection vers `job_id` existant si hash identique).

---

## 10. Inspirations (depuis le skill)

- `file-uploads/file-uploads-validation-storage.md` : validation 3 couches (extension + taille côté client avant envoi, magic bytes côté serveur dans J0).
- `states/ui-states-management.md` : barre de progression déterminée avec pourcentage réel, anti-flicker `150ms`.
- `forms/form-design-usability.md` : contraintes visibles dès l'état `idle`, validation immédiate au dépôt/sélection.
- `ux-writing/jakob-nielsen-errors.md` : messages d'erreur neutres en 3 temps (constat, raison sans jargon, action de sortie).
- `ui-craft/emil-motion.md` : courbe `cubic-bezier(0.23, 1, 0.32, 1)`, `transform: scaleX()` au lieu de `width`, zéro animation bloquante.
