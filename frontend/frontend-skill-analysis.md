# Analyse Exhaustive du Skill Frontend (`.claude/skills/`)

Synthèse factuelle des règles extraites de l'ensemble des modules pertinents pour Vidéalithe dans `.claude/skills/`. Aucune règle n'a été inventée.

---

## 1. Palettes de couleurs (`ui-craft/`, `dark-mode/`, `branding/`)
- **Espace perceptuel OKLCH obligatoire** (`HSL` banni) pour calculer des palettes homogènes et préserver la clarté perçue.
- **Règle 60-30-10 sur les surfaces** : ~60% fond neutre, ~30% cartes/bordures/structure, ~10-15% accent réservé strictement aux actions décisives (max 2 points d'impact, jamais en décoration). *(Variante branding : 70% neutres $H \pm 5^\circ, C \le 0.010$ / 20% typo & surfaces / 10% accent $C \approx 0.14–0.20$).*
- **Mode Dark distinct** : conception séparée du mode clair, jamais d'inversion mécanique, et interdiction du noir pur `#000000` ou blanc pur `#ffffff` en fond.
- **Mode Light & Anti-FOUC** : toggle binaire Light/Dark (jamais tri-state), détection `prefers-color-scheme`, persistance `localStorage`, script/init avant tout rendu CSS, jamais de `transition: background-color` sur `:root`.
- **Contraste vérifié** : WCAG AA minimum ≥ 4.5:1 sur le texte normal, ≥ 3:1 sur le grand texte (≥18pt / ≥14pt gras) et sur les composants interactifs/bordures.

## 2. Typographie (`ui-craft/references/typography.md`, `creative/`)
- **Rendu CSS global** : `-webkit-font-smoothing: antialiased`, `-moz-osx-font-smoothing: grayscale`, `text-rendering: optimizeLegibility`, `-webkit-text-size-adjust: 100%`.
- **Familles recommandées vs bannies** : `Outfit`, `Plus Jakarta Sans`, `JetBrains Mono` autorisées ; `Inter`, `Roboto`, `Arial`, `Space Grotesk`, `Geist` (par défaut) formellement bannies.
- **Mesure & Line-height** : corps de texte plafonné à `max-width: 65ch` ; titres `line-height: 1.05–1.2` ; corps `1.5–1.65` ; micro-copies/badges `1.2–1.3`.
- **Typographie fluide** : dimensionnement via CSS `clamp()`.
- **Stabilité & Données** : `font-variant-numeric: tabular-nums` obligatoire sur compteurs/chronomètres/tableaux ; aucune graisse `< 400` ; zéro variation de `font-weight` au `:hover` ou `:active` (reflow interdit).
- **Mobile** : `font-size: 16px` minimum sur les inputs pour empêcher le zoom automatique iOS.

## 3. Animations & Motion
### Règles générales (`emil-motion.md`, `motion.md`, `motion-design/`)
- **3 échelles de durée** : Micro-interactions **< 120 ms** (`.btn` `80ms`, focus `120ms`) ; Transitions de composants (modale, drawer, popover) **150–300 ms** ; Chorégraphies d'entrée / onboarding **2.0–2.5 s** au total.
- **Courbes CSS officielles** : `--ease-ui-primary: cubic-bezier(0.23, 1, 0.32, 1)`, `--ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1)`, `--ease-in-out-smooth: cubic-bezier(0.65, 0, 0.35, 1)`, `--ease-exit-accel: cubic-bezier(0.32, 0, 0.67, 0)`. `ease-in` interdit à l'entrée.
- **Propriétés animables exclusives** : **`transform`** et **`opacity`** (interdit : `width`, `height`, `top`, `left`, `margin`, `padding`, `box-shadow`). `will-change` retiré dès la fin de l'animation.
- **Émergence & Springs** : partir de `scale(0.95)` min (`scale(0)` interdit) ; rebond spring plafonné à `0.1–0.15` max ; flou cinétique uniquement si vitesse **> ~900 px/s** ; respect strict de `@media (prefers-reduced-motion: reduce)`.
- **Zéro animation** sur les actions répétées **100+/jour**.

### Motion Choreography (`ui-craft/references/motion-choreography.md`)
- **5 Hard Rules** : (1) 1 seule entrée par conteneur (pas d'anim parent + stagger enfants), (2) zéro stagger sur UI haute fréquence ou clavier (menus, CMD+K, onglets), (3) stagger uniforme interdit — les délais doivent décroître (ex: `0ms, 75ms, 135ms, 180ms, 210ms` pour `n+5`), (4) ne jamais bloquer l'interaction, (5) interruptible en vol sans saut.
- **Casting & Relations** : 1 seul *Lead*, *Support* (amplitude réduite), *Decoration* (`opacity` pur), *Static* ; relations *Together*, *Overlap*, *Sequence*, *Carry*.
- **Budgets temporels** : UI Produit/Dashboard **≤ 300 ms** au total ; cartes max **5** animées (stagger `70–80ms`), les suivantes arrivent ensemble ; éléments non focalisés en staging à `opacity: 0.3`.

### Microinteractions (`ux-writing/references/microinteractions.md`)
- **4 piliers (Dan Saffer)** : *Trigger* (toujours visible avec alternative clavier), *Rules* (contraintes en amont), *Feedback* (< **100 ms** perçu, transformation directe du composant plutôt qu'un toast distant ; Undo **15 à 30s** pour actions majeures), *Loops & Modes* (sauvegarde auto 10s, backoff exponentiel).

> **Exception documentée** : `background-color` est autorisé sur les `:hover`, `:focus` et `:active` des contrôles interactifs (boutons, tabs, liens). Cette exception ne s'applique PAS aux animations d'entrée/sortie ou aux transitions de layout. Justification : pas de reflow, feedback utilisateur direct.

## 4. Copywriting & UX Writing (`ux-writing/SKILL.md`, `jakob-nielsen-errors.md`, `creative/`)
- **Structure d'erreur en 3 temps (Jakob Nielsen)** : (1) Constat neutre et direct, (2) Raison sans jargon, (3) Action corrective avec bouton de sortie directe.
- **Formulations bannies** : codes techniques bruts (`Error 500`, `413 Payload Too Large`, `NullPointerException`, `Échec de parse JSON`), blâme utilisateur (*"Vous avez fait une erreur"*), impasses sans sortie (*"Une erreur est survenue"* seul), clichés de prompt (*"Fait avec soin"*, *"Propulsé par l'IA"*), saturation d'em-dashes (`—`), emojis dans titres/boutons/navigation.
- **Microinteractions text (`troiscoups-advice.md`)** : micro-copy d'état au présent (`[Sujet] [Verbe] [État]`, ex. *"Votre site s'ouvre."*), promesses courtes (< 5 mots pour overlays).

## 5. Anti-Slop (`anti-slop-visual-engineering.md`, `taste-dials.md`)
- Interdiction des gradients violet/bleu génériques sans impératif de marque.
- Interdiction des emojis en icônes UI (SVG inline Lucide `stroke-width="2"` obligatoire).
- Interdiction des illustrations SVG génériques (unDraw), des blobs décoratifs, des cartes shadcn/Tailwind identiques répétées en grille (`rounded-xl border bg-card p-6 shadow-sm` × 6), et des cartes imbriquées (*nested cards*).
- Pas de texte gris mort sur fond coloré ; pas de tracking négatif sur le corps de texte ; `text-wrap: balance` réservé aux titres courts (`text-wrap: pretty` sur le corps).

## 6. Images & Backgrounds (`visual-content/`)
- **Formats stricts** : Hero AVIF/WebP (`< 200 Ko`), Vignettes WebP (`< 60 Ko`), Icônes/Logos SVG (`< 15 Ko`), Micro-animations CSS/Lottie (`< 40 Ko`), Boucles vidéo MP4/WebM sans son (`< 2,5 Mo`, 5–10s).
- **Anti-slop visuel** : pas de placeholders *"image coming soon"*, pas d'anomalies anatomiques ou peaux plastifiées IA.

## 7. Layout & Composition (`layout/SKILL.md`, `ui-craft/`)
- `scrollbar-gutter: stable` sur `html` + `scroll-padding-top: 80px` (pour sticky header).
- Landmarks HTML5 stricts (`<header>`, `<nav>`, un seul `<main>`, `<footer>`) + skip-link visible au premier Tab.
- Header `sticky` avec `backdrop-filter: blur(12px)`.

## 8. Formulaires & Inputs (`forms/SKILL.md`, `form-design-usability.md`)
- **Disposition verticale sur une colonne** (pas de formulaires en zigzag multi-colonnes, sauf champs naturellement liés comme date + CVC).
- **Labels au-dessus de l'input** (`<label for="...">` obligatoire) ; ne jamais utiliser `placeholder` en substitut de `<label>`.
- **Attributs `autocomplete` obligatoires** sur 100% des champs personnels (`given-name`, `email`, `tel`, etc.).
- **Protocole de validation** : valider exclusivement au `blur` ou au `submit` (jamais au `keystroke` initial) ; effacer l'erreur immédiatement dès l'événement `input` (retirer `aria-invalid`) ; lier via `aria-describedby` + `role="alert"` ; auto-focus sur le premier champ invalide après soumission.

## 9. États UI (`states/SKILL.md`, `ui-states-management.md`)
- **Seuils temporels anti-flicker** : `< 150ms` zéro indicateur ; `150ms – 2s` skeleton screen ou micro-spinner localisé ; `> 2s` barre de progression déterminée avec libellé explicatif.
- **Skeletons** : géométrie fidèle au contenu attendu (zéro reflow), shimmer CSS `1.5s infinite cubic-bezier(0.23, 1, 0.32, 1)` désactivé sous `prefers-reduced-motion`.
- **Progress indicators** : déterminés dès que mesurable (uploads, étapes) ; indéterminés uniquement pour attentes réseau inconnues.
- **Feedback de succès** : `role="status"` + `aria-live="polite"` ; si action réversible, visible **6 à 8 secondes** min avec bouton `"Annuler (Undo)"`.

## 10. Gestion d'erreurs & Pages d'erreur (`error-pages/`)
- **Zéro Soft 404** : retourner les vrais codes HTTP (`404`, `410`, `503`), jamais HTTP `200`.
- **Page 404** : `<meta name="robots" content="noindex, follow">`, explication sans jargon, barre de recherche (`role="search"`), liens clés, conservation du `<header>` et `<footer>`.
- **Page 500** : afficher un `Incident ID` unique pour le support.
- **Page 503** : `Retry-After: 3600` et `Cache-Control: no-store`.

## 11. Accessibilité (`accessibility/SKILL.md`, `wcag-checklist.md`)
- **WCAG 2.2 Niveau AA** : texte normal **≥ 4.5:1**, grand texte / composants UI / bordures d'inputs **≥ 3:1**.
- **Zoom 200%** sans perte ni scroll horizontal (`rem`, `em`, `ch`).
- **Focus visible** : `outline: 2px solid ...; outline-offset: 3px`, contraste ≥ 3:1, jamais occulté par un bandeau sticky (`2.4.11`).
- **Cibles tactiles (2.5.8)** : minimum **24×24 px CSS**.
- **Authentification / Saisie (3.3.8)** : interdiction formelle de bloquer le "Coller" (`onpaste`).

## 12. Performance & Core Web Vitals (`performance/core-web-vitals.md`)
- **Objectifs CWV** : **LCP < 2.5s** (`fetchpriority="high"` sur hero, CSS critique inline, TTFB < 600ms) ; **INP < 200ms** (pas de tâche JS > 50ms sur le main thread, `scheduler.yield()`, anim GPU uniquement) ; **CLS < 0.1** (`aspect-ratio` / `width` & `height` obligatoires).
- **Budget bundle JS** : bundle initial **< 200 Ko gzippé**, imports dynamiques `import()`, `"sideEffects": false`.
- **Compression & Cache** : Brotli (niveau 6) + Gzip fallback ; assets hashés `max-age=31536000, immutable` ; HTML `max-age=0, must-revalidate`.

## 13. Responsive & Mobile (`responsive/mobile-navigation.md`)
- **Cibles tactiles** : Apple HIG **44×44 pt/px** (via pseudo-élément `::after` centré sur petites icônes) ; WCAG 2.2 **24×24 px**.
- **Menu / Drawer mobile** : `<nav role="dialog" aria-modal="true" hidden>`, transition GPU `transform: translateX(100%) -> 0` (`250ms cubic-bezier(0.32, 0.72, 0, 1)`), piège de focus, fermeture via `Escape` avec restitution du focus, `overflow: hidden` sur `body`.
- **Menus multi-niveaux (> 2)** : bannir les accordéons verticaux infinis ; préférer le drill-down horizontal.
- **Hover tactile** : `@media (hover: hover)` obligatoire.

## 14. State Management (`state-management/state-management-patterns.md`)
- **Séparation stricte Serveur vs Client** : jamais de données d'API distantes dans Zustand/Redux.
- **État serveur (TanStack Query)** : clés structurées `['ressource', id]`, `staleTime` de **1 à 5 minutes**, mises à jour optimistes avec `onMutate` / rollback `onError` / `invalidateQueries` dans `onSettled`.
- **État client UI (Zustand)** : réservé à l'état UI éphémère (`isSidebarOpen`, modales, préférences) consommé via sélecteurs atomiques.
- **URL comme source de vérité** : persister filtres, recherche (`q`), onglet actif et pagination dans `searchParams` (`{ replace: true }`).

## 15. Upload de fichiers (`file-uploads/file-uploads-validation-storage.md`)
- **Validation OWASP 3 couches** : extension autorisée + MIME client + **magic bytes** côté serveur.
- **Limites recommandées par le skill** : Images **5 Mo**, Documents **20 Mo**, Vidéos **100 Mo** *(note : Vidéalithe surcharge la limite vidéo à 500 Mo dans `config.py`)*.
- **Nommage & Sécurité** : renommage systématique par **UUID v4**, URLs présignées courtes (**5 min** PUT, **≤ 15 min** GET privé), strip EXIF sur images.

## 16. SEO & Meta (`meta/seo-meta-tags.md`)
- **Title** : **< 60 caractères** (~580px), mot-clé principal au début.
- **Description** : **150 à 160 caractères**.
- **Open Graph / Twitter** : `og:image` min **1200×630 px**, `twitter:card="summary_large_image"`, 100% des balises dans `<head>`.
- **`robots.txt`** : `Disallow: /` strictement interdit en production ; `<meta name="robots" content="noindex, follow">` sur pages techniques.

## 17. Icônes & PWA (`icons/pwa-icons.md`)
- `favicon.ico` multi-résolution (`16×16`, `32×32`, `48×48`), `favicon.svg` avec `@media (prefers-color-scheme: dark)` intégré.
- `apple-touch-icon.png` fixe **180×180 px**.
- `site.webmanifest` avec icônes **192×192** et **512×512** (`purpose: "any"`) + entrée séparée `512×512` `purpose: "maskable"` (contenu critique dans la **safe zone centrale de 80%**).

## 18. Realtime / WebSocket (`realtime/realtime-websocket-sse.md`)
- **SSE vs WebSocket** : SSE pour flux unidirectionnels serveur→client (reconnexion auto HTTP/2) ; WebSocket pour échanges bidirectionnels interactifs.
- **Heartbeat** : ping/heartbeat toutes les **25 000 ms (25 s)**.
- **Reconnexion** : `reconnectionAttempts: Infinity`, `reconnectionDelay: 1000`, `reconnectionDelayMax: 5000`, `randomizationFactor: 0.5` (jitter), `timeout: 20000`, rattrapage d'historique via `last-event-id` / curseur.

## 19. Testing (`testing/testing-strategy.md`)
- **Testing Trophy (Kent C. Dodds)** : statique → unitaires (Vitest) → **intégration en priorité** (Vitest + Testing Library) → E2E parcours critiques (Playwright).
- **Playwright E2E** : sélecteurs orientés utilisateur (`getByRole`, `getByLabel`, `getByText`), zéro `waitForTimeout()` fixe, contexte isolé par scénario.
- **Régression visuelle** : captures d'états `Default`, `Hover`, `Focus`, `Disabled`, `Error`, `Dark Mode` sur **375px** et **1280px**.

## 20. User Settings (`user-settings/user-settings-architecture.md`)
- Catégories séparées (*Profil*, *Sécurité*, *Notifications*, *Facturation*, *Données Personnelles*).
- Sauvegarde explicite pour identité/sécurité ; auto-save avec toast pour préférences d'affichage mineures.
- Zone de danger isolée avec double verrou (mot de passe + saisie `"SUPPRIMER"`), export RGPD JSON/CSV.

## 21. Taste & Esthétique premium (`creative/references/taste-dials.md`, `data-visualization/`)
- **Protocole 3 Dials pré-code** (`DESIGN_VARIANCE`, `MOTION_INTENSITY`, `VISUAL_DENSITY`, défaut `8 / 6 / 4`).
- **Règle "Motion Claimed, Motion Shown"** : si `MOTION_INTENSITY > 4`, la page doit réellement bouger (chorégraphie d'entrée + scroll reveals + micro-interactions physiques), sinon descendre à **3**.
- **Data Visualization** (`data-visualization/` — pertinent pour les palettes et courbes de mouvement) : pas de distinction rouge/vert seule, palettes daltonisme-safe (Okabe-Ito, Viridis), double codage (couleur + forme/pointillé), `<table class="sr-only">` ou données brutes accessibles, camembert interdit si > 4 catégories.

## 22. Ce que le skill ne contient pas (à jour)
- **Ton éditorial marketing spécifique** : pas de liste de mots marketing interdits (*"Boostez"*, *"Révolutionnez"*, *"Oups"*) ni de charte de ton éditorial au-delà de l'UX writing d'erreurs/états et de l'anti-slop — ces règles ont été définies manuellement dans `frontend/quality-charter.md`.
- **Style d'illustration des empty states** : pas de prescription de style graphique (line-art, gradient mesh) — défini manuellement dans `frontend/quality-charter.md` (icône Lucide sobre 48×48px + texte + CTA sur fond canvas).
- **Règle spécifique des backgrounds vidéo sur vues data-dense** : définie manuellement dans `frontend/quality-charter.md`.
- *Note sur `motion-design/` (partie Remotion)* : les règles Remotion/MP4 (`useCurrentFrame`, `interpolate`) concernent la génération vidéo, non le DOM React standard.
