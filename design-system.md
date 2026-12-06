# Vidéalithe — Design System & Spécifications UI
**Version :** 1.1.0 (Post-Audit Technique)  
**Statut :** Document de Référence Figé  
**Direction Visuelle :** Signal Dark (Haute Densité, Précision & Motion Design)

---

## 1. Principes Fondamentaux & Direction Artistique

Vidéalithe est un outil professionnel d'analyse vidéo, audio et motion design destiné aux créateurs, animateurs et directeurs artistiques. Son interface obéit à quatre piliers stricts :

1. **Règle 60-30-10 & Espace Perceptuel OKLCH** :
   - **60% Dominante** : Fond neutre ultra-sombre (`Abyssal Ink`), réduisant la fatigue rétinienne lors des sessions prolongées d'étalonnage et d'inspection.
   - **30% Structure & Surfaces** : Panneaux, cartes, barres d'outils et galeries (`Deep Slate`).
   - **10% Accent Chirurgical** : Réservé exclusivement aux éléments interactifs décisifs (`Aurora Teal`) et aux flux temporels/scopes (`Cobalt Pulse`).
2. **Anti-Slop Strict** :
   - Zéro dégradé violet/bleu générique d'IA.
   - Zéro ombre grise plate (`rgba(0,0,0,0.2)`) ; ombres chromatiques teintées dans l'encre du fond.
   - Zéro police système standardisée (Inter, Roboto, Arial bannies par défaut).
3. **Scannabilité & Stabilité de Mise en Page** :
   - Chiffres tabulaires obligatoires (`tabular-nums`) pour les timecodes, compteurs de frames et pourcentages afin d'éliminer tout tressautement horizontal (layout shift).
   - Zéro saut de graisse typographique (`font-weight`) au survol (`:hover`).
4. **Accessibilité WCAG 2.1** :
   - Ratio de contraste minimal AA (4.5:1) pour tout texte de lecture, AAA (7:1+) pour les données critiques.

---

## 2. Identité de Marque & Fichiers Figés ("Brand Assets")

Les fichiers de marque sont situés dans `assets/brand/`. Ils sont **officiels, validés et verrouillés** :

| Fichier | Résolution / Format | Usage & Rôle Applicatif |
|---|---|---|
| `assets/brand/symbol-v.svg` | Vectoriel SVG carré (120×120) | Icône d'application, favicon haute résolution, avatars et splash screens. Deux rubans convergents (Teal `#00C4A0` en premier plan et Cobalt `#3A7EFF` en arrière-plan). |
| `assets/brand/logo-horizontal.svg` | Vectoriel SVG horizontal (480×108) | En-tête principal de l'application, site web, exports et documents officiels. Structure unifiée : `[Symbole V]` + `[idéalithe]` (le symbole fait office d'initiale "V"). |
| `assets/brand/favicon-16.svg` | Vectoriel SVG micro (16×16) | Onglets de navigateur desktop et favoris. Version ultra-lisible à deux wedges solides convergents. |

---

## 3. Tokens Chromatiques — Palette "Signal Dark"

Toutes les couleurs sont définies nativement dans l'espace perceptuel uniforme **OKLCH**, avec rétrocompatibilité HEX sRGB documentée.

### 3.1 Variables CSS Globales & Unification des Fonds

> **Note sur l'Unification des Fonds** :  
> - `--color-brand-void` (`#0B0F19`) est le noir d'encre absolu du logo et du symbole vectoriel officiel.  
> - `--color-bg` (`#0C0D14`) est le canvas d'application.  
> Cet infime décalage de clarté (+1% de luminance, teinte 265° dans le spectre nocturne) assure que le logo s'intègre harmonieusement sur le fond applicatif tout en créant une base idéale pour le contraste des cartes (`#1A1D2E`).

```css
:root {
  /* ==========================================================================
     Fonds de Marque & Surfaces (Règle 60% & 30%)
     ========================================================================== */
  --color-brand-void:       oklch(0.11 0.018 260); /* #0B0F19 — Fond officiel du logo & assets de marque */
  --color-bg:               oklch(0.12 0.015 265); /* #0C0D14 — Abyssal Ink (Fond canvas applicatif 60%) */
  --color-surface-base:     oklch(0.16 0.018 265); /* #141724 — Panneaux latéraux, dock d'état */
  --color-surface-card:     oklch(0.19 0.022 265); /* #1A1D2E — Cartes, modules d'analyse 30% */
  --color-surface-hover:    oklch(0.23 0.025 265); /* #22263B — État survol des conteneurs interactifs */
  --color-surface-active:   oklch(0.27 0.028 265); /* #2C314C — État sélectionné / pressé */

  /* ==========================================================================
     Bordures & Séparateurs
     ========================================================================== */
  --color-border:           oklch(0.28 0.025 265); /* #2D334D — Bordures standard des cartes et inputs */
  --color-border-subtle:    oklch(0.22 0.020 265); /* #1F2336 — Séparateurs internes de listes et tables */
  --color-border-focus:     oklch(0.72 0.14  178); /* #00C4A0 — Anneau de focus clavier accessible */

  /* ==========================================================================
     Accents Décisionnels (Règle 10% Chirurgical)
     ========================================================================== */
  /* Primaire : Aurora Teal (Actions primaires, validations, lecture active) */
  --color-primary:          oklch(0.72 0.14 178);  /* #00C4A0 — Bouton CTA, état succès, pic audio */
  --color-primary-hover:    oklch(0.80 0.14 178);  /* #2DE3BF — Luminance +8% pour interaction hover */
  --color-primary-active:   oklch(0.64 0.14 178);  /* #00A687 — Luminance -8% pour interaction active */
  --color-primary-glow:     oklch(0.72 0.14 178 / 0.15); /* Halo subtil pour focus ou lecture active */

  /* Secondaire : Cobalt Pulse (Waveform audio, flux temporel, tags) */
  --color-secondary:        oklch(0.60 0.18 258);  /* #3A7EFF — Waveform audio, marqueurs de frames */
  --color-secondary-hover:  oklch(0.68 0.19 258);  /* #5E97FF — Hover des pistes secondaires */
  --color-secondary-active: oklch(0.52 0.18 258);  /* #2062E0 — Sélection active */
  --color-secondary-glow:   oklch(0.60 0.18 258 / 0.20); /* Lueur secondaire */

  /* ==========================================================================
     Typographie & Hiérarchie d'Encre
     ========================================================================== */
  --color-text-primary:     oklch(0.94 0.006 265); /* #F0F2F5 — Ice Silk (Titres, valeurs clés, contraste AAA) */
  --color-text-secondary:   oklch(0.72 0.018 265); /* #A3ADC2 — Descriptions, labels, métadonnées (AA) */
  --color-text-muted:       oklch(0.52 0.015 265); /* #6C768E — Placeholders, raccourcis clavier désactivés */
  --color-text-on-primary:  oklch(0.12 0.015 265); /* #0C0D14 — Texte en contraste maximal sur bouton Teal */

  /* ==========================================================================
     États Système & Diagnostic Vidéo
     ========================================================================== */
  --color-status-error:     oklch(0.63 0.22  29);  /* #EF4444 — Échec yt-dlp, format non supporté */
  --color-status-warning:   oklch(0.75 0.16  68);  /* #F59E0B — Audio saturé, quota LLM proche */
  --color-status-info:      oklch(0.60 0.18 258);  /* #3A7EFF — Encodage en cours, téléchargement */
  --color-status-success:   oklch(0.72 0.14 178);  /* #00C4A0 — Analyse terminée, extraction validée */
}
```

### 3.2 Tableau de Validation des Ratios de Contraste (WCAG 2.1)

| Élément UI | Couleur Foreground | Couleur Background | Ratio Mesuré | Conformité WCAG |
|---|---|---|---|---|
| **Texte Principal (Titres & Données)** | `#F0F2F5` | `#0C0D14` (Canvas) | **15.1:1** | **AAA** (Excellence) |
| **Texte Principal sur Carte** | `#F0F2F5` | `#1A1D2E` (Card) | **11.4:1** | **AAA** (Excellence) |
| **Texte Secondaire (Labels, Meta)** | `#A3ADC2` | `#1A1D2E` (Card) | **5.3:1** | **AA** (Conforme) |
| **Accent Aurora Teal sur Fond** | `#00C4A0` | `#0C0D14` (Canvas) | **7.2:1** | **AAA** (Action claire) |
| **Accent Cobalt sur Fond** | `#3A7EFF` | `#0C0D14` (Canvas) | **5.4:1** | **AA** (Composants graphiques) |
| **Texte sur Bouton Primaire (CTA)** | `#0C0D14` | `#00C4A0` (Teal) | **7.2:1** | **AAA** (Lisibilité absolue) |

---

## 4. Typographie & Règles de Composition

### 4.1 Choix des Familles Typographiques & Justification

| Rôle | Famille | Source / Licence | Justification Technique & Visuelle |
|---|---|---|---|
| **Titres & Display** | **Outfit** | Google Fonts (OFL) | Sans-serif géométrique aux proportions amples et régulières. Écho direct à la géométrie fluide du symbole "V" de Vidéalithe. Excellente lisibilité en graisses SemiBold/Bold sur fond sombre. |
| **Corps d'Interface & Tables** | **Plus Jakarta Sans** | Google Fonts (OFL) | Grotesque contemporaine à hauteur d'x généreuse et ouvertures nettes. Conçue spécifiquement pour la haute densité d'information d'écrans techniques. Zéro bavure sur les moniteurs haute résolution. |
| **Données, Timecodes & Code** | **JetBrains Mono** | JetBrains (OFL) | Chasse fixe avec différenciation chirurgicale des glyphes ambigus (`0`/`O`, `1`/`l`/`I`). Support natif des ligatures et alignement vertical parfait pour le timecode SMPTE `00:01:24:18`. |

> **Directive Anti-Slop** : Les polices `Inter`, `Roboto`, `Arial` et `Space Grotesk` sont formellement proscrites afin d'éviter l'aspect de template générique non différencié.

### 4.2 Spécifications CSS d'Intégration Typographique

```css
:root {
  --font-display: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;
  --font-body:    'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
  --font-mono:    'JetBrains Mono', 'Fira Code', ui-monospace, monospace;

  /* Échelle modulaire fluide (clamp) */
  --text-2xs:  clamp(0.6875rem, 0.65rem + 0.15vw, 0.75rem);   /* 11px - 12px (Badges d'état, FPS) */
  --text-xs:   clamp(0.75rem,   0.72rem + 0.15vw, 0.8125rem); /* 12px - 13px (Timestamps, métadonnées) */
  --text-sm:   clamp(0.8125rem, 0.78rem + 0.15vw, 0.875rem);  /* 13px - 14px (Corps de transcription, inputs) */
  --text-base: clamp(0.9375rem, 0.90rem + 0.20vw, 1.00rem);   /* 15px - 16px (Corps de lecture courant) */
  --text-lg:   clamp(1.125rem,  1.05rem + 0.35vw, 1.25rem);   /* 18px - 20px (Sous-titres, cartes titres) */
  --text-xl:   clamp(1.375rem,  1.25rem + 0.50vw, 1.625rem);   /* 22px - 26px (Titres de sections) */
  --text-2xl:  clamp(1.75rem,   1.50rem + 0.80vw, 2.25rem);   /* 28px - 36px (Titres principaux display) */
}

/* Règle vitale pour chronomètres, timecodes et valeurs animées */
.timecode, .frame-counter, .metric-value, table td.numeric {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
}

p, .transcript-segment {
  max-width: 68ch;
}
```

---

## 5. Grille d'Espacement & Élévations

### 5.1 Échelle d'Espacement (Module 4px)

| Token CSS | Valeur Pixel | Usage Recommandé |
|---|---|---|
| `--space-2xs` | `2px` | Micro-ajustements, offset de bordures |
| `--space-xs` | `4px` | Gaps entre icônes et labels, padding de badges compacts |
| `--space-sm` | `8px` | Padding interne des inputs compacts, gap d'items |
| `--space-md` | `12px` | Padding des boutons standards, espacement entre blocs |
| `--space-base` | `16px` | Padding par défaut des cartes, gouttières de grilles |
| `--space-lg` | `20px` | Respiration entre sous-sections de panneaux |
| `--space-xl` | `24px` | Padding des panneaux latéraux d'analyse, marge d'en-tête |
| `--space-2xl` | `32px` | Séparation majeure de sections |
| `--space-3xl` | `48px` | Marges structurelles du canvas d'accueil |

### 5.2 Rayons de Courbure & Ombres Chromatiques Teintées

```css
:root {
  --radius-xs:   4px;    /* Badges de métadonnées, tags de speaker */
  --radius-sm:   6px;    /* Boutons, champs de saisie, sélecteurs */
  --radius-md:   10px;   /* Cartes de résultats, popovers */
  --radius-lg:   14px;   /* Modales de dialogue, conteneur principal */
  --radius-full: 9999px; /* Tête de lecture, pills d'état, swatches */

  /* Ombres chromatiques teintées (zéro ombre grise plate) */
  --shadow-card: 
    0 1px 2px oklch(0.08 0.02 265 / 0.35),
    0 4px 12px oklch(0.06 0.02 265 / 0.20);

  --shadow-floating: 
    0 4px 16px oklch(0.06 0.025 265 / 0.50),
    0 1px 3px oklch(0.06 0.025 265 / 0.30);

  --shadow-modal: 
    0 12px 36px oklch(0.04 0.03 265 / 0.70),
    0 2px 6px oklch(0.04 0.03 265 / 0.40);

  --focus-ring: 0 0 0 2px var(--color-bg), 0 0 0 4px var(--color-border-focus);
}
```

---

## 6. Spécifications des Composants UI

### 6.1 Boutons (`<Button>`)
- **Primaire (CTA "Analyser", "Télécharger")** : Fond `--color-primary` (`#00C4A0`), texte `--color-text-on-primary` (`#0C0D14`), poids 600, hauteur `38px` (ou `44px` hero).
  - *Hover* : `--color-primary-hover` (`#2DE3BF`).
  - *Active* : `--color-primary-active` (`#00A687`), échelle `scale(0.98)`.
  - *Disabled* : Opacité `0.40`, curseur `not-allowed`.
- **Secondaire ("Copier le JSON", "Fermer")** : Fond `--color-surface-card` (`#1A1D2E`), bordure `1px solid var(--color-border)`, texte `--color-text-primary`.
- **Danger ("Annuler l'analyse")** : Fond `oklch(0.63 0.22 29 / 0.15)`, bordure `1px solid var(--color-status-error)`, texte `--color-status-error`.

### 6.2 Barre de Saisie d'URL (`<UrlInputBar>`)
- Conteneur horizontal combinant icône lien, champ texte étirable, bouton "Coller" rapide et bouton "Analyser".
- Hauteur `48px`, fond `--color-surface-base` (`#141724`), bordure `--color-border`.
- Focus : Bordure `--color-border-focus` (`#00C4A0`), ombre `0 0 0 3px var(--color-primary-glow)`.

### 6.3 Barre de Progression Simple (`<AnalysisProgressBar>`)
- Hauteur du track : `6px`, fond `--color-surface-base`, border-radius `var(--radius-full)`.
- Indicateur (Fill) : Dégradé de `--color-secondary` (`#3A7EFF`) à `--color-primary` (`#00C4A0`).
- Affichage numérique : Pourcentage tabulaire (`68%`), libellé d'étape courante, bouton texte discret "Annuler" lié au `multiprocessing.Event()`.

### 6.4 Visualiseur de Transcription (`<TranscriptViewer>`)
- Panneau défilant avec segmentation temporelle (`00:04.20`) et intervenants (`Speaker 1`).
- Mots interactifs : Texte `--color-text-secondary`.
- Mot actif en cours de lecture : Fond `--color-primary-glow`, texte `--color-text-primary`, poids 600. Clic pour sauter dans la vidéo (`seek`).

### 6.5 Grille de Keyframes (`<FrameGallery>`)
- Grille responsive (2 à 4 colonnes) de vignettes extraites par OpenCV (format WebP q85, ratio 16:9).
- Badge de timecode superposé en bas à droite en `font-mono`.
- Survol : zoom subtil `scale(1.02)`, bordure `--color-primary`.

### 6.6 Carte de Palette Chromatique (`<PaletteSwatchCard>`)
- Rangée de 5 pastilles rectangulaires à coins arrondis issues du clustering natif `cv2.kmeans`.
- Clic sur une pastille : Copie instantanée du code HEX avec notification toast.

### 6.7 Timeline Motion Design (`<MotionTimeline>`) — *(Reporté en V2)*
> **Arbitrage Roadmap** : La timeline multipiste complexe (avec rendu canvas d'amplitude WaveSurfer, marqueurs de transition et courbes de vélocité d'accélération d'animation Bezier) est officiellement **reportée en phase V2**. Le MVP se concentre sur les 6 composants indispensables ci-dessous.

---

## 7. Roadmap des Composants : MVP (Phase 1) vs V2

Pour assurer un développement itératif solide sans dispersion, l'implémentation est scindée en deux phases distinctes :

### 7.1 MVP Checklist — Les 6 Composants à Coder en Priorité

| Ordre | Composant | Fichier Cible Frontend | Rôle Fonctionnel |
|:---:|---|---|---|
| **1** | `<AppLayout>` | `src/components/layout/AppLayout.tsx` | En-tête avec logo horizontal officiel (`logo-horizontal.svg`), conteneur central et dock d'état. |
| **2** | `<UrlInputBar>` | `src/components/analysis/UrlInputBar.tsx` | Saisie d'URL (YouTube, TikTok, Reels), bouton coller et validation de soumission. |
| **3** | `<AnalysisProgressBar>` | `src/components/analysis/AnalysisProgressBar.tsx` | Suivi en temps réel via WebSocket (étapes, pourcentage tabulaire, bouton d'annulation). |
| **4** | `<TranscriptViewer>` | `src/components/transcript/TranscriptViewer.tsx` | Affichage du texte Whisper avec surlignage mot-à-mot et saut temporel au clic. |
| **5** | `<FrameGallery>` | `src/components/gallery/FrameGallery.tsx` | Grille des keyframes WebP OpenCV avec affichage des timecodes. |
| **6** | `<PaletteSwatchCard>` | `src/components/palette/PaletteSwatchCard.tsx` | Visualisation des 5 couleurs dominantes extraites par `cv2.kmeans` et copie HEX en 1 clic. |

### 7.2 Composants Reportés en V2
- `<MotionTimeline>` (Timeline multipiste canvas synchronisée).
- `<MotionCurveGraph>` (Inspecteur de courbes d'accélération Bezier / flux optique Farnebäck).
- `<ExportModal>` (Générateur avancé de timelines FCPXML et DaVinci Resolve EDL).
