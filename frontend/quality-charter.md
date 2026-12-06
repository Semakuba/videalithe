# Charte Qualité Frontend — Vidéalithe

Document de référence obligatoire avant toute création de composant React (Phases J2–J5).

---

## 3 Principes Directeurs

1. **Chaque chiffre est mono et tabulaire** (`font-mono tabular-nums`) — timecodes, durées, compteurs de frames, pourcentages et scores de confiance ne doivent jamais provoquer de décalage horizontal.
2. **Aucun état vide sans action possible** — tout état vide affiche un constat neutre, une explication contextuelle et un CTA primaire clair.
3. **Chaque erreur propose une sortie** — aucune stack trace ni code HTTP brut ; formulation en 3 temps (Constat, Raison, Démarche conseillée) avec bouton de réessai ou action alternative.

---

## Ton éditorial

Vidéalithe parle à des professionnels (motion designers, créateurs, monteurs). Le ton est sobre, direct, technique. Jamais marketing, jamais inspirant, jamais exclamatif.

### Ce qu'on dit
- Verbes d'action à l'infinitif ou impératif selon contexte : "Analyser", "Coller un lien", "Exporter", "Réessayer"
- Chiffres précis quand disponibles : "3 scènes détectées", pas "plusieurs scènes"
- Termes techniques assumés (le public les connaît) : "transcription mot-à-mot", "palette CIELAB", "easing curve"
- Voix active : "Vidéalithe analyse" pas "l'analyse est effectuée par Vidéalithe"

### Ce qu'on ne dit PAS
- **Marketing** : "Boostez", "Révolutionnez", "Libérez votre créativité", "Transformez vos vidéos", "Nouvelle ère", "Révolution"
- **Inspirant** : "Donnez vie à vos idées", "Créez sans limites", "Laissez-vous inspirer"
- **Exclamatif** : point d'exclamation interdit sauf urgence critique (rare)
- **Emojis décoratifs** : zéro emoji dans les titres, boutons, navigation, labels. Exception : icônes SVG (Lucide) pour les boutons-icônes.
- **Mentions IA** : "Propulsé par l'IA", "Fait avec ❤️", "Intelligence artificielle de pointe", "Powered by Gemini"
- **Faux-cul** : "Nous sommes ravis de...", "Nous avons le plaisir de...", "C'est avec joie que..."
- **Superlatifs** : "le meilleur", "ultra-rapide", "incroyable", "exceptionnel"

### Exemples comparatifs

| ❌ À éviter | ✅ À utiliser |
|---|---|
| "Boostez votre créativité avec Vidéalithe !" | "Analyser une vidéo" |
| "Révolutionnez votre workflow" | "Extraire la transcription, les palettes et le mouvement" |
| "Propulsé par l'IA Gemini" | "Synthèse créative (Gemini)" |
| "Oups ! Une erreur est survenue :(" | "Impossible de joindre TikTok. Vérifiez que le compte est public ou réessayez dans 30 secondes." |
| "Aucune analyse pour le moment ✨" | "Aucune analyse en cours. Collez un lien ou déposez un fichier pour commencer." |
| "Bienvenue sur Vidéalithe 🚀" | "Station d'analyse vidéo" (ou rien) |

---

## Empty states : règles visuelles

Le skill prescrit "icône sobre + texte + CTA". Voici les règles exactes du projet :

### Structure
1. **Icône SVG (Lucide)** : 48×48px, stroke-width 1.5, couleur `--color-text-muted`. Jamais d'illustration complexe, jamais d'image bitmap, jamais de gradient.
2. **Titre** : `--font-display`, taille 20px, `--color-text-primary`, poids 600. Max 40 caractères.
3. **Description** : `--font-body`, taille 14px, `--color-text-secondary`, max-width 65ch. 1-2 phrases max.
4. **CTA primaire** : bouton `--color-primary`, texte `--color-bg` (inversé), 38px hauteur.
5. **CTA secondaire** (optionnel) : bouton ghost, texte `--color-text-secondary`.
6. **Espacement** : padding vertical 48px, gap entre éléments 16px, gap entre icône et titre 24px.

### Ce qu'on utilise
- **Icône Lucide** unique et sobre. Exemples : `Link`, `Upload`, `Inbox`, `FileVideo`, `Sparkles` (pour la synthèse IA, pas pour le branding), `Clock` (analyse en cours), `AlertCircle` (erreurs).
- **Fond** : `--color-bg` (pas de carte, pas de panel). L'empty state vit dans le canvas.
- **Animation d'apparition** : `fade-in + translateY(8px)` sur 300ms, easing `cubic-bezier(0.23, 1, 0.32, 1)`. Icône légèrement décalée (stagger 60ms) par rapport au texte.

### Ce qu'on n'utilise PAS
- Illustrations SVG génériques (unDraw, Storyset, Freepik)
- Illustrations 3D (Blender, Spline)
- Illustrations isométriques complexes
- Photos/bitmaps dans les empty states
- Blobs, vagues, gradients mesh
- Lottie animations (trop lourd pour un empty state)
- Emojis en guise d'icône (✨🎬📹)
- Messages "coming soon" ou "loading..." persistants

### Exemples de copy pour empty states Vidéalithe

**Landing (aucune analyse) :**
- Icône : `Link`
- Titre : "Aucune analyse en cours"
- Description : "Collez un lien TikTok, YouTube ou Reels, ou déposez un fichier vidéo pour lancer une analyse."
- CTA : "Coller un lien" (focus sur l'input)

**Onglet Upload vide :**
- Icône : `Upload`
- Titre : "Déposez votre vidéo"
- Description : "Formats supportés : MP4, MOV, WebM, MKV, AVI. Taille max 500 Mo."
- CTA : "Parcourir les fichiers"

**Transcript vide (Whisper n'a rien détecté) :**
- Icône : `MicOff`
- Titre : "Aucune parole détectée"
- Description : "Cette vidéo ne contient pas de piste audio exploitable ou est uniquement musicale."
- CTA : "Voir les palettes et le mouvement" (lien vers les autres sections)

---

## Les 10 Piliers de Qualité

### 1. Copywriting (Nielsen & UX Writing)
- **À privilégier** : phrases courtes, voix active, précision technique accessible, erreurs structurées en 3 temps (*Que s'est-il passé ? Pourquoi ? Que faire ?*).
- **À bannir** : jargon système (`Error 500`, `JSON parse failed`, `ECONNREFUSED`), culpabilisation de l'utilisateur, libellés vagues (`Erreur inconnue`, `OK`).
- **Boutons asynchrones** : conserver le libellé pendant l'action (`Analyse en cours...`), verrouiller contre le double-clic.

### 2. Typographie
- **Familles** : `Outfit` (titres/display), `Plus Jakarta Sans` (corps/UI), `JetBrains Mono` (timecodes, HEX, métriques). `Inter`, `Roboto`, `Arial`, `Space Grotesk` strictement bannis.
- **Mesure & Rythme** : `max-width: 65ch` sur les textes courants ; `line-height: 1.05–1.2` (titres), `1.5–1.65` (corps), `1.2–1.3` (badges).
- **Stabilité** : `tabular-nums` sur toute donnée chiffrée ; aucune graisse `< 400` ; zéro changement de `font-weight` au survol (`:hover`).

### 3. Animations (Emil Kowalski & Troiscoups)
- **Durées** : `< 120 ms` (micro-interactions), `150–300 ms` (modales/tiroirs), `2.0–2.5 s` (séquences d'entrée). Zéro animation sur les actions haute fréquence.
- **Easings** : `cubic-bezier(0.23, 1, 0.32, 1)` ou `ease-out` à l'entrée ; `ease-in` interdit en entrée. Pas de `scale(0)` (minimum `scale(0.95)`).
- **Propriétés autorisées** : exclusivement `transform` et `opacity` (reflow interdit sur `width`, `height`, `top`, `left`, `box-shadow`).
- **Accessibilité** : respect strict de `@media (prefers-reduced-motion: reduce)`.

### 4. Couleurs (Dual-Theme Light + Dark)
- **Tokens exclusifs** : aucune couleur hexadécimale en dur dans le JSX (`[data-theme="dark"]` / `[data-theme="light"]` via variables CSS).
- **Règle 60-30-10** : 60% fond neutre (`bg-bg`), 30% surfaces/cartes (`bg-surface-card`), 10% accent décisionnel (`text-primary`, `bg-primary`).
- **Contraste** : WCAG 2.2 AA minimum (4.5:1 texte, 3:1 composants UI) dans les deux modes.

### 5. Espacements
- **Grille stricte 4px** (multiples Tailwind : `4px / p-1`, `8px / p-2`, `12px / p-3`, `16px / p-4`, `24px / p-6`, `32px / p-8`, `48px / p-12`).
- **Stabilité layout** : `scrollbar-gutter: stable` sur `html`.

### 6. États obligatoires
Chaque composant interactif doit spécifier et implémenter les 8 états pertinents :
`idle`, `hover` (encapsulé `@media (hover: hover)`), `focus-visible` (`.focus-ring`), `active`, `disabled`, `loading` (anti-flicker : délai 150ms, affichage min 300ms + skeletons fidèles), `empty`, `error`.

### 7. Accessibilité (WCAG 2.2 AA)
- Navigation clavier complète (`Tab`, `Shift+Tab`, `Enter`, `Space`, `Escape`), zéro piège de focus.
- Cibles interactives ≥ `24×24 px`, focus ring ≥ `2px` jamais masqué.
- Landmarks HTML5 (`<header>`, `<nav>`, un seul `<main>`, `<footer>`), `<label for="...">` systématiques, `aria-live="polite"` pour la progression temps réel WebSocket.

### 8. Performance
- Animations 60fps sur compositeur GPU uniquement (`transform`, `opacity`).
- `CLS = 0` (dimensions réservées sur les miniatures WebP et skeletons).
- Lazy loading des médias et chunks lourds ; bundle JS initial cible `< 300 Ko` gzippé.

### 9. Micro-détails & Anti-Slop
- Icônes SVG stroke uniformes via `lucide-react` (zéro emoji en icône UI).
- Aucun gradient violet/bleu générique, aucune illustration SVG générique type unDraw, aucun blob décoratif.
- Sélection de texte teintée (`--color-primary`), tooltips clairs, toasts non-bloquants avec fermeture clavier.

### 10. Cohérence cross-composants & Règle des Backgrounds
- **Cohérence** : chaque composant est précédé d'un blueprint rempli d'après `component-blueprint-template.md`.
- **Comportement strict des backgrounds** :
  - **Landing page / empty state** : vidéo de fond autorisée uniquement si `< 5s`, `< 2 Mo`, en boucle, très compressée, **lazy-loaded** après le premier paint, avec **poster frame visible**, et désactivée sous `prefers-reduced-motion: reduce`.
  - **Vues data-dense** (transcript, frames, palettes, timeline motion, synthèse IA) : **AUCUNE vidéo en arrière-plan**. Seuls des dégradés CSS subtils ou SVG légers sont autorisés.
