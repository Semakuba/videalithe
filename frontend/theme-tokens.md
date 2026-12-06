# Theme Tokens — Vidéalithe

Architecture dual-theme pilotée par variables CSS (`:root, [data-theme="dark"]` et `[data-theme="light"]`), mappée dans `frontend/tailwind.config.js` sans aucune valeur hexadécimale codée en dur dans les composants.

---

## Mode Light (opt-in / préférence système claire)

| Token CSS | Valeur HEX | Équivalent OKLCH | Rôle |
|---|---|---|---|
| `--color-brand-void` | `#E8ECF0` | `oklch(0.940 0.006 245)` | Plus sombre que le canvas pour contraste |
| `--color-bg` | `#EEF1F4` | `oklch(0.955 0.006 245)` | Canvas principal gris froid (60%) |
| `--color-surface-base` | `#F7F9FB` | `oklch(0.980 0.003 245)` | Header, sidebar (légèrement plus clair que canvas) |
| `--color-surface-card` | `#FFFFFF` | `oklch(1.000 0.000 0)` | Cartes UNIQUEMENT — élévation par ombre (30%) |
| `--color-surface-hover` | `#E3E8ED` | `oklch(0.928 0.008 245)` | Survol interactif |
| `--color-surface-active` | `#D6DDE5` | `oklch(0.896 0.011 245)` | Sélection active |
| `--color-border` | `#CDD5DF` | `oklch(0.868 0.013 245)` | Bordure standard |
| `--color-border-subtle` | `#E1E7ED` | `oklch(0.924 0.008 245)` | Séparateur interne / header |
| `--color-text-primary` | `#0C0D14` | `oklch(0.12 0.015 265)` | Texte principal |
| `--color-text-secondary` | `#4B5563` | `oklch(0.45 0.025 260)` | Labels, descriptions |
| `--color-text-muted` | `#8B95A3` | `oklch(0.66 0.018 255)` | Placeholders, états désactivés |
| `--color-text-on-primary` | `#0C0D14` | `oklch(0.12 0.015 265)` | Texte sur bouton primary |
| `--color-primary` | `#00A887` | `oklch(0.65 0.13 178)` | Accent Teal assombri pour fond clair (10%) |
| `--color-primary-hover` | `#00C4A0` | `oklch(0.72 0.14 178)` | Survol CTA primaire |
| `--color-primary-active` | `#008C6F` | `oklch(0.57 0.12 178)` | État pressé (UI) ; TEXTE TEAL LARGE uniquement (≥18pt) — ratio 4.22:1 AA Large |
| `--color-secondary` | `#2062E0` | `oklch(0.52 0.18 258)` | Cobalt assombri (waveform, liens) |
| `--color-secondary-hover` | `#3A7EFF` | `oklch(0.60 0.18 258)` | Survol accent secondaire |
| `--color-secondary-active` | `#1E52B8` | `oklch(0.45 0.17 258)` | État pressé accent secondaire |
| `--color-status-error` | `#DC2626` | `oklch(0.58 0.22 27)` | Erreurs critiques |
| `--color-status-warning` | `#D97706` | `oklch(0.67 0.17 65)` | Avertissements |
| `--color-status-success` | `#059669` | `oklch(0.60 0.14 163)` | Succès |

> **Règle stricte** : en light mode, la profondeur est créée par les **ombres multi-couches** (`--shadow-card`, `--shadow-floating`, `--shadow-header`) et non par la couleur seule. Le blanc pur (`#FFFFFF`) est réservé exclusivement aux cartes élevées (`--color-surface-card`) posées sur un canvas `#EEF1F4` habité d'un dot-grid subtil, d'un grain SVG et d'un halo teal.

### Ratios de contraste mesurés (Mode Light)
- `--color-text-primary` (`#0C0D14`) sur `--color-bg` (`#EEF1F4`) : **17.10:1** (WCAG AAA)
- `--color-text-primary` (`#0C0D14`) sur `--color-surface-card` (`#FFFFFF`) : **19.39:1** (WCAG AAA)
- `--color-text-secondary` (`#4B5563`) sur `--color-surface-card` (`#FFFFFF`) : **7.56:1** (WCAG AAA)
- `--color-text-secondary` (`#4B5563`) sur `--color-bg` (`#EEF1F4`) : **6.67:1** (WCAG AA/AAA)
- `--color-secondary` (`#2062E0`) sur `--color-bg` (`#EEF1F4`) : **4.77:1** (WCAG AA)
- `--color-secondary` (`#2062E0`) sur `--color-surface-card` (`#FFFFFF`) : **5.41:1** (WCAG AA)
- `--color-status-error` (`#DC2626`) sur `--color-surface-card` (`#FFFFFF`) : **4.83:1** (WCAG AA)
- `--color-primary` (`#00A887`) sur `--color-surface-card` (`#FFFFFF`) : **3.02:1** (WCAG AA UI ≥ 3:1 pour icônes/bordures).
- `--color-text-on-primary` (`#0C0D14`) sur `--color-primary` (`#00A887`) : **6.42:1** (WCAG AA normal ≥ 4.5:1 ✓).
- `--color-primary-active` (`#008C6F`) sur `--color-surface-card` (`#FFFFFF`) : **4.22:1** (valide WCAG AA Large ≥ 3:1 pour texte ≥ 18pt / 14pt bold, mais échoue WCAG AA normal text 4.5:1).

> **Règle** : le bouton primary utilise `--color-text-on-primary` (`#0C0D14`) dans les DEUX modes (`8.68:1` en dark, `6.42:1` en light — conforme WCAG AA normal dans les deux modes). Pour du texte coloré sur fond clair, `--color-primary-active` (`#008C6F`) est réservé au large text (≥18pt), boutons ghost avec bordure ou états pressed.

### Justification des ajustements vs Mode Dark
Le teal `#00C4A0` et le cobalt `#3A7EFF` du mode Signal Dark perdent en lisibilité sur fond clair (`#F4F6F8`/`#FFFFFF`). Ils sont assombris (`#00A887` et `#2062E0`) pour conserver la signature chromatique Vidéalithe tout en respectant les seuils WCAG AA sur fond clair. Le canvas `#F4F6F8` associé à un halo radial subtil (`oklch(0.72 0.14 178 / 0.04)`) et des ombres chromatiques (`oklch(0.12 0.015 265 / 0.06)`) donne de la profondeur aux cartes `#FFFFFF`.

---

## Mode Dark (défaut / identité Signal Dark)

| Token CSS | Valeur HEX | Équivalent OKLCH | Rôle |
|---|---|---|---|
| `--color-brand-void` | `#0B0F19` | `oklch(0.11 0.018 260)` | Noir d'encre des brand assets |
| `--color-bg` | `#0C0D14` | `oklch(0.12 0.015 265)` | Abyssal Ink — Canvas (60%) |
| `--color-surface-base` | `#141724` | `oklch(0.16 0.018 265)` | Panneaux latéraux, header |
| `--color-surface-card` | `#1A1D2E` | `oklch(0.19 0.022 265)` | Cartes d'analyse (30%) |
| `--color-surface-hover` | `#22263B` | `oklch(0.23 0.025 265)` | Survol interactif |
| `--color-surface-active` | `#2C314C` | `oklch(0.27 0.028 265)` | Sélection active |
| `--color-border` | `#2D334D` | `oklch(0.28 0.025 265)` | Bordure standard |
| `--color-border-subtle` | `#1F2336` | `oklch(0.22 0.020 265)` | Séparateur interne |
| `--color-text-primary` | `#F0F2F5` | `oklch(0.94 0.006 265)` | Ice Silk — Texte principal |
| `--color-text-secondary` | `#A3ADC2` | `oklch(0.72 0.018 265)` | Labels, métadonnées |
| `--color-text-muted` | `#6C768E` | `oklch(0.52 0.015 265)` | Placeholders, raccourcis |
| `--color-text-on-primary` | `#0C0D14` | `oklch(0.12 0.015 265)` | Texte sur bouton primary |
| `--color-primary` | `#00C4A0` | `oklch(0.72 0.14 178)` | Aurora Teal — CTA, succès (10%) |
| `--color-primary-hover` | `#2DE3BF` | `oklch(0.80 0.14 178)` | Survol CTA primaire |
| `--color-primary-active` | `#00A687` | `oklch(0.64 0.14 178)` | État pressé |
| `--color-secondary` | `#3A7EFF` | `oklch(0.60 0.18 258)` | Cobalt Pulse — Waveform, tags |
| `--color-status-error` | `#EF4444` | `oklch(0.63 0.22 29)` | Erreurs critiques |
| `--color-status-warning` | `#F59E0B` | `oklch(0.75 0.16 68)` | Avertissements |
| `--color-status-success` | `#00C4A0` | `oklch(0.72 0.14 178)` | Succès |

### Ratios de contraste mesurés (Mode Dark)
- `--color-text-primary` (`#F0F2F5`) sur `--color-bg` (`#0C0D14`) : **17.28:1** (WCAG AAA)
- `--color-text-primary` (`#F0F2F5`) sur `--color-surface-card` (`#1A1D2E`) : **14.87:1** (WCAG AAA)
- `--color-text-secondary` (`#A3ADC2`) sur `--color-surface-card` (`#1A1D2E`) : **7.40:1** (WCAG AAA)
- `--color-primary` (`#00C4A0`) sur `--color-bg` (`#0C0D14`) : **8.68:1** (WCAG AAA)
- `--color-text-on-primary` (`#0C0D14`) sur `--color-primary` (`#00C4A0`) : **8.68:1** (WCAG AAA ✓)
- `--color-secondary` (`#3A7EFF`) sur `--color-bg` (`#0C0D14`) : **5.18:1** (WCAG AA)

---

## Comportement de sélection du thème

Implémenté dans `frontend/src/lib/theme.ts` et exécuté avant `ReactDOM.createRoot(...).render(...)` dans `frontend/src/main.tsx` :
1. Au chargement : lecture de `localStorage.getItem('videalithe-theme')`.
2. Si `null` : interrogation de `window.matchMedia('(prefers-color-scheme: dark)').matches` (fallback `dark` si `matchMedia` absent).
3. Application immédiate via `document.documentElement.setAttribute('data-theme', theme)`.
4. Toggle manuel : persiste `'light' | 'dark'` dans `localStorage` et met à jour `data-theme`.
5. Écoute de `matchMedia.addEventListener('change', ...)` uniquement lorsqu'aucune préférence manuelle n'est enregistrée dans `localStorage`.

---

## Classes Tailwind

Stratégie configurée dans `frontend/tailwind.config.js` :
```js
darkMode: ['class', '[data-theme="dark"]']
```

---

## Interdictions

- Aucune transition de `background-color` sur `:root` ou `body` lors du changement de thème (évite tout flash visuel).
- Aucune inversion mathématique naïve des couleurs (chaque mode est designé indépendamment).
- Le `--focus-ring` (`0 0 0 2px var(--color-bg), 0 0 0 4px var(--color-primary)`) doit rester visible dans les deux modes.
