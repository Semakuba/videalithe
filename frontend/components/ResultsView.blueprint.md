# Blueprint : ResultsView

## 1. Objectif
Afficher les résultats complets d'une analyse vidéo terminée (`JobResponse`) dans une interface structurée en deux colonnes : transcription karaoké mot-à-mot synchronisée à gauche, galerie de frames clés 3×3 et cartes de palettes chromatiques par scène à droite.

---

## 2. Wireframe ASCII (5 états)

### État 1 — `loading` (fetch `GET /api/v1/jobs/{jobId}` en cours)
```text
+-----------------------------------------------------------------------------+
|  Résultats de l'analyse              job #4bfc233c   [ Nouvelle analyse ]   |
+-----------------------------------------------------------------------------+
|  +---------------------------------------+  +----------------------------+  |
|  |  Transcription                        |  |  Frames clés               |  |
|  |  [░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░]     |  |  [░░░░] [░░░░] [░░░░]      |  |
|  |  [░░░░░░░░░░░░░░░░░░░░░░░░]           |  |  [░░░░] [░░░░] [░░░░]      |  |
|  |  [░░░░░░░░░░░░░░░░░░░░░░░░░░░░]       |  |  [░░░░] [░░░░] [░░░░]      |  |
|  |                                       |  +----------------------------+  |
|  |  [ > Lecture ]   00:00 / 00:19        |  |  Palettes par scène        |  |
|  +---------------------------------------+  |  [░░░░░░░░░░░░░░░░░░░░░░]  |  |
|                                             +----------------------------+  |
+-----------------------------------------------------------------------------+
```

### État 2 — `principal` (transcript + frames + palettes visibles)
```text
+-----------------------------------------------------------------------------+
|  Résultats de l'analyse · Me at the zoo   job #4bfc233c  [Nouvelle analyse] |
+-----------------------------------------------------------------------------+
|  +---------------------------------------+  +----------------------------+  |
|  |  Transcription                        |  |  Frames clés               |  |
|  |  [Play]  00:04 / 00:19   [FR/EN]      |  |  +------+ +------+ +------+|  |
|  |                                       |  |  | F1   | | F2   | | F3   ||  |
|  |  Alright, so here we are in front of  |  |  +------+ +------+ +------+|  |
|  |  the [elephants] the cool thing about |  |  +------+ +------+ +------+|  |
|  |  these guys is that they have really  |  |  | F4   | | F5   | | F6   ||  |
|  |  really really long trunks...         |  |  +------+ +------+ +------+|  |
|  |                                       |  |  +------+ +------+ +------+|  |
|  +---------------------------------------+  |  | F7   | | F8   | | F9   ||  |
|  |  Synthèse multimodale (Gemini)        |  |  +------+ +------+ +------+|  |
|  |  Plan fixe d'introduction face caméra |  +----------------------------+  |
|  |  avec ton descriptif...               |  |  Palettes par scène        |  |
|  +---------------------------------------+  |  Scène 1 · 0,0 s – 6,2 s   |  |
|                                             |  [■][■][■][■][■] Copier HEX|  |
|                                             |  Scène 2 · 6,2 s – 12,8 s  |  |
|                                             |  [■][■][■][■][■] Copier HEX|  |
|                                             +----------------------------+  |
+-----------------------------------------------------------------------------+
```

### État 3 — `transcript vide` (Whisper n'a rien détecté)
```text
+-----------------------------------------------------------------------------+
|  Résultats de l'analyse              job #34198f3b   [ Nouvelle analyse ]   |
+-----------------------------------------------------------------------------+
|  +---------------------------------------+  +----------------------------+  |
|  |  Transcription                        |  |  Frames clés               |  |
|  |                                       |  |  [F1]   [F2]   [F3]        |  |
|  |  Aucune parole détectée. Cette vidéo  |  |  [F4]   [F5]   [F6]        |  |
|  |  ne contient pas de piste audio       |  |  [F7]   [F8]   [F9]        |  |
|  |  exploitable.                         |  +----------------------------+  |
|  |  (Lecteur audio masqué)               |  |  Palettes par scène        |  |
|  +---------------------------------------+  |  Scène 1 · [■][■][■][■][■] |  |
|                                             +----------------------------+  |
+-----------------------------------------------------------------------------+
```

### État 4 — `erreur` (fetch échoué ou job `FAILED`)
```text
+-----------------------------------------------------------------------------+
|  Résultats de l'analyse              job #e1260917   [ Nouvelle analyse ]   |
+-----------------------------------------------------------------------------+
|  ! Impossible de charger les résultats de l'analyse. Le serveur ne répond   |
|    pas ou la session a expiré. Cliquez sur Réessayer ou lancez une nouvelle |
|    analyse.                                                                 |
|                                            [ Réessayer ] [ Nouvelle analyse]|
+-----------------------------------------------------------------------------+
```

### État 5 — `synthèse IA absente` (`GEMINI_API_KEY` non configurée / quota)
```text
+-----------------------------------------------------------------------------+
|  +---------------------------------------+  +----------------------------+  |
|  |  Transcription (normale)              |  |  Frames clés + Palettes    |  |
|  +---------------------------------------+  |  (normales)                |  |
|  |  Synthèse multimodale                 |  |                            |  |
|  |  Synthèse IA non disponible. La clé   |  |                            |  |
|  |  API Gemini n'est pas configurée ou   |  |                            |  |
|  |  le quota est atteint.                |  |                            |  |
|  +---------------------------------------+  +----------------------------+  |
+-----------------------------------------------------------------------------+
```

---

## 3. Structure du composant

`ResultsView` est découpé en **4 sous-composants** principaux :
1. **`ResultsHeader`** : titre `Résultats de l'analyse`, titre vidéo si disponible, badge `job #{job_id.slice(0, 8)}` (`font-mono tabular-nums`), bouton `Nouvelle analyse`.
2. **`TranscriptViewer`** : transcription karaoké mot-à-mot synchronisée avec `<audio>` (ou timer de lecture) :
   - Barre de contrôle : bouton `Lecture` / `Pause`, timecode courant / durée totale (`font-mono tabular-nums`), badge langue (`FR` / `EN`) et info mouvement dominant (`dominant_easing`).
   - Flux de mots interactifs (`transcript[]`) : surlignage dynamique du mot actif (`currentTime >= word.start && currentTime <= word.end`) et clic sur un mot pour sauter à `word.start`.
   - Bloc **Synthèse multimodale** sous le transcript (ou fallback `Synthèse IA non disponible`).
3. **`FrameGallery`** : grille `grid-cols-3` (desktop) affichant les frames clés WebP (`frames[]`), avec survol agrandi + aperçu palette et ouverture en modal lightbox au clic (`Prev` / `Next` / `Escape`).
4. **`PaletteSwatchCard`** (une carte séparée par scène dans `scenes[]`) : miniature frame de la scène, plage temporelle (`0,0 s – 6,2 s`, `tabular-nums`), 5 pastilles couleur interactives (`HEX` au survol + click-to-copy), bouton `Copier HEX` (copie la liste des 5 codes HEX séparés par virgule).

**Layout responsive** :
- **Desktop (`lg:grid-cols-12`)** : `TranscriptViewer` à gauche (`lg:col-span-7`, ~60 %), `FrameGallery` + `Palettes par scène` à droite (`lg:col-span-5`, ~40 %).
- **Mobile (`< 1024px`)** : empilement vertical 1 colonne (`grid-cols-1`).

---

## 4. États détaillés par sous-composant

### `TranscriptViewer`
- **`idle`** : aucun mot surligné, bouton `Lecture` prêt, timecode à `00:00`.
- **`playing`** : mot actif surligné en teal (`bg-primary/15 text-primary font-medium`), transition `150ms ease-out` sur `background-color, color`.
- **`transcript vide`** : si `transcript === null || transcript.length === 0`, lecteur masqué et affichage du message `Aucune parole détectée. Cette vidéo ne contient pas de piste audio exploitable.`.
- **Actions** : `Lecture` / `Pause`, `click-to-seek` sur n'importe quel mot (`onClick` → `seekTo(word.start)`).

### `FrameGallery`
- **`loading`** : grille skeleton 3×3 (`9` tuiles `aspect-video bg-surface-base animate-pulse rounded-md`).
- **`loaded`** : grille 3×3 des frames WebP (`object-cover rounded-md`), apparition en cascade (`stagger`).
- **`empty`** : si `frames === null || frames.length === 0`, pas de grille et message `Aucune frame extraite.`.
- **Hover sur frame** : `scale(1.02)` + élévation `shadow-[var(--shadow-floating)]`, surimpression discrète du timecode / palette associée (`opacity: 0 -> 1`, `200ms`).
- **Click sur frame** : ouverture d'une lightbox modale avec navigation `Précédent` / `Suivant` (`ArrowLeft` / `ArrowRight`) et fermeture (`Escape`).

### `PaletteSwatchCard` (une carte par scène)
- **`idle`** : miniature frame de la scène + timestamps (`font-mono tabular-nums`) + 5 pastilles carrées/arrondies (`min 28×28 px`, fond = `#HEX` dynamique du backend).
- **Hover pastille** : `scale(1.1)` (`150ms`), affichage du code `#HEX` (`font-mono uppercase`) et copie au clic dans le presse-papier avec toast `Copié dans le presse-papier` (`2s`).
- **`palette vide`** : si `colors.length === 0`, affichage de `Palette non disponible pour cette scène.`.

---

## 5. Textes exacts (ton éditorial `quality-charter.md`)

- **Titre principal** : `Résultats de l'analyse`
- **Sous-titres** : `Transcription` · `Frames clés` · `Palettes par scène` · `Synthèse multimodale`
- **Transcript vide** : `Aucune parole détectée. Cette vidéo ne contient pas de piste audio exploitable.`
- **Frames vide** : `Aucune frame extraite.`
- **Palette vide** : `Palette non disponible pour cette scène.`
- **Synthèse IA absente** : `Synthèse IA non disponible. {ai_skipped_reason || "La clé API Gemini n'est pas configurée."}`
- **Bouton copy palette** : `Copier HEX`
- **Confirmation copy** : `Copié dans le presse-papier` *(toast 2 s)*
- **Boutons** : `Nouvelle analyse` · `Réessayer` · `Lecture` · `Pause`
- **Erreur fetch (Nielsen 3 temps)** :
  `Impossible de charger les résultats de l'analyse. Le serveur ne répond pas ou la session a expiré. Cliquez sur Réessayer ou lancez une nouvelle analyse.`

*(Zéro point d'exclamation, zéro emoji, zéro terme marketing.)*

---

## 6. Animations

| Élément | Durée | Easing | Propriétés animées | Détail |
|---|---|---|---|---|
| Apparition des frames | `300ms` | `cubic-bezier(0.23, 1, 0.32, 1)` | `transform, opacity` | Stagger `fade-in + translateY(8px -> 0)`, délai `50ms` entre chaque frame (max 9 frames visibles dans la grille) |
| Highlight karaoké | `150ms` | `ease-out` | `background-color, color` | Transition douce du mot actif |
| Hover frame | `200ms` | `cubic-bezier(0.23, 1, 0.32, 1)` | `transform, opacity` | `scale(1.02)` + apparition de l'overlay (`box-shadow` statique au hover via classe, non animé) |
| Hover pastille couleur | `150ms` | `cubic-bezier(0.23, 1, 0.32, 1)` | `transform` | `scale(1.1)` |
| Copy toast | `200ms` | `cubic-bezier(0.23, 1, 0.32, 1)` | `transform, opacity` | `translateY(6px -> 0)` + `opacity: 0 -> 1`, auto-masqué après `2000ms` |

Uniquement `transform`, `opacity`, `color` et `background-color` (aucune animation sur `width`, `height`, `top`, `left`, `box-shadow`). Respect strict de `@media (prefers-reduced-motion: reduce)`.

---

## 7. Tokens utilisés (light + dark)

- **Surfaces** : `bg-surface-card`, `bg-surface-base`, `bg-surface-hover`, `bg-primary/15`
- **Bordures** : `border-border`, `border-border-subtle`, `border-primary`
- **Textes** : `text-ink-primary`, `text-ink-secondary`, `text-ink-muted`, `text-primary`, `text-[var(--color-text-on-primary)]`, `text-status-error`, `text-status-success`
- **Ombres & Focus** : `shadow-[var(--shadow-card)]`, `shadow-[var(--shadow-floating)]`, `.focus-ring`
- **Couleurs dynamiques** : pastilles `style={{ backgroundColor: hex }}` issues de `ScenePalette.colors` (avec bordure `border-border-subtle` pour garder une séparation nette des couleurs très claires/sombres).

---

## 8. Accessibilité

- **Conteneur principal** : `role="region"`, `aria-label="Résultats de l'analyse"`.
- **Transcript karaoké** : chaque mot cliquable possède `role="button"`, `tabIndex={0}`, `aria-label="Aller à {start} s"` (et support `Enter`/`Space`).
- **Frames** : `role="img"`, `alt="Frame {index + 1} à {timestamp} s"` (avec cible cliquable pour la lightbox).
- **Pastilles palette** : `role="button"`, `tabIndex={0}`, taille minimale `28×28 px` (≥ `24×24 px` WCAG 2.2), `aria-label="Copier {hex}"`, support `Enter`/`Space` + `.focus-ring`.
- **Toast de copie** : `role="status"`, `aria-live="polite"`.
- **Erreurs** : `role="alert"` (sans `aria-live="polite"` redondant).
- **Lightbox modale** : `role="dialog"`, `aria-modal="true"`, fermeture via `Escape` avec restitution du focus sur la frame d'origine.

---

## 9. Cas limites

1. **Transcript vide (`transcript: []` ou `null`)** : afficher `Aucune parole détectée. Cette vidéo ne contient pas de piste audio exploitable.`, masquer le lecteur audio.
2. **Frames vides (`frames: []` ou `null`)** : afficher `Aucune frame extraite.`, masquer la grille 3×3.
3. **Palette partielle (`< 5` couleurs)** : afficher uniquement les pastilles présentes sans erreur d'index.
4. **Job `FAILED`** : afficher le message mappé (`mapBackendError`) + bouton `Réessayer` et `Nouvelle analyse`.
5. **Synthèse IA absente (`ai_synthesis: null`)** : afficher `Synthèse IA non disponible` + `ai_skipped_reason`.
6. **Vidéo très longue (`> 100` scènes)** : pagination ou fenêtrage/virtualisation de la liste des `PaletteSwatchCard` (ex. affichage par tranches de `24` cartes avec bouton `Afficher plus` ou virtualisation DOM pour éviter > 500 nœuds pastilles).
7. **Clic sur frame** : ouverture en modal lightbox avec navigation `Précédent` / `Suivant`.
8. **Prérequis média backend (à vérifier en J4-CODE)** : `frame_path` et `audio_path` dans `JobResponse` sont actuellement des chemins disque locaux (`storage/temp/...`). Pour les afficher dans le navigateur (`<img>` / `<audio>`), un endpoint/mount statique sécurisé côté backend (ex. `/api/v1/jobs/{job_id}/media/...`) sera requis lors de J4-CODE.

---

## 10. Inspirations (depuis le skill)

- `ui-craft/emil-motion.md` : `cubic-bezier(0.23, 1, 0.32, 1)`, animations `transform`/`opacity` uniquement.
- `ux-writing/jakob-nielsen-errors.md` : erreurs en 3 temps avec actions de sortie (`Réessayer`, `Nouvelle analyse`).
- `states/ui-states-management.md` : anti-flicker `150ms`, skeletons géométriques 3×3 fidèles au layout.
- `data-visualization/` : ne jamais coder d'information par la couleur seule (pastilles doublées du code HEX textuel et d'un `aria-label` explicite).
- `accessibility/wcag-checklist.md` : `aria-live="polite"` sur toast, focus visible `.focus-ring`, cibles ≥ `24×24 px`, modale accessible `Escape`.
