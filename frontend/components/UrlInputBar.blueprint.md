# Blueprint : UrlInputBar (J2a — Conteneur & Onglet URL)

> **Statut** : Blueprint de conception pré-implémentation (aucun code React dans cette phase).  
> **Références** : `frontend/theme-tokens.md`, `frontend/quality-charter.md`, `frontend/frontend-skill-analysis.md`.

---

## 1. Objectif

Fournir le point d'entrée principal de Vidéalithe permettant de soumettre une URL vidéo publique (TikTok, YouTube, Instagram, Facebook, X/Twitter) avec détection instantanée de plateforme, validation non-intrusive et lancement immédiat de l'analyse asynchrone, tout en présentant le sélecteur d'onglets vers le futur mode Upload.

---

## 2. Wireframe ASCII

### 2.1 État Idle (URL vide, placeholder visible)
```text
+-----------------------------------------------------------------------+
|  ( [●] URL )   ( Upload [Bientôt] )                                   |
+-----------------------------------------------------------------------+
|  [🔗]  Coller un lien TikTok, YouTube ou Reels...   [Coller] [Analyser]|
+-----------------------------------------------------------------------+
  ^                                                               ^
  Icone Link (muted)                                 Bouton désactivé
```

### 2.2 État Focus (input actif, focus ring visible)
```text
+-----------------------------------------------------------------------+
|  ( [●] URL )   ( Upload [Bientôt] )                                   |
+-----------------------------------------------------------------------+
| ╔═══════════════════════════════════════════════════════════════════╗ |
| ║ [🔗]  https://www.tik|                           [Coller] [Analyser]║ |
| ╚═══════════════════════════════════════════════════════════════════╝ |
+-----------------------------------------------------------------------+
  ^ Focus ring 2px (--color-primary) autour de la barre d'input
```

### 2.3 État URL valide (badge plateforme + bouton actif)
```text
+-----------------------------------------------------------------------+
|  ( [●] URL )   ( Upload [Bientôt] )                                   |
+-----------------------------------------------------------------------+
|  [▶ TikTok]  https://www.tiktok.com/@scout2015/...  [×]    [ Analyser ]|
+-----------------------------------------------------------------------+
   ^ Badge plateforme (--color-primary / --color-secondary)   ^ CTA actif
```

### 2.4 État URL invalide (message d'erreur Nielsen 3 temps)
```text
+-----------------------------------------------------------------------+
|  ( [●] URL )   ( Upload [Bientôt] )                                   |
+-----------------------------------------------------------------------+
|  [!]  https://example.com/video.mp4                 [×]    [Analyser] |
|  ╰─ Bordure --color-status-error                                      |
+-----------------------------------------------------------------------+
  ⚠ Domaine non pris en charge. Vidéalithe analyse actuellement TikTok,
    YouTube, Instagram, Facebook et X. Collez un lien issu de l'une de
    ces plateformes pour lancer l'analyse.
```

### 2.5 État Loading (analyse en cours, input readonly, spinner)
```text
+-----------------------------------------------------------------------+
|  ( [●] URL )   ( Upload [Bientôt] )                                   |
+-----------------------------------------------------------------------+
|  [▶ TikTok]  https://www.tiktok.com/@scout2015/...  [ ◌ Analyse... ]  |
+-----------------------------------------------------------------------+
   ^ Input en readonly (sélection texte possible)     ^ Bouton verrouillé
```

---

## 3. Structure du composant

| Sous-élément | Rôle | Taille / Géométrie | Position | Tokens utilisés |
|---|---|---|---|---|
| **Conteneur principal** | Wrapper centré du composant | `max-width: 720px`, `width: 100%`, `padding: 0` | Centré dans `<main>` | `bg-transparent` |
| **Tabs switcher** | Bascule entre mode URL et Upload | `height: 36px`, `padding: 4px`, `border-radius: 10px` | Au-dessus de la barre (`margin-bottom: 12px`) | `bg-surface-base`, `border-border-subtle`, indicateur actif `bg-surface-card` + `--shadow-card` |
| **Tab "URL"** | Onglet actif J2a | `height: 28px`, `padding: 0 12px`, cible ≥ `24×24px` | Gauche du switcher | `text-ink-primary` (actif), `font-body`, `13px` |
| **Tab "Upload"** | Placeholder désactivé J2b | `height: 28px`, `padding: 0 12px`, badge `"Bientôt"` | Droite du switcher | `text-ink-muted`, `opacity-60`, `cursor-not-allowed`, badge `bg-surface-hover` |
| **Barre d'input (Form)** | `<form>` encapsulant la saisie et les actions | `min-height: 54px`, `padding: 6px 6px 6px 14px`, `border-radius: 14px` | Corps principal | `bg-surface-card`, `border-border`, `--shadow-card` |
| **Icône / Badge plateforme** | Icône `Link` en idle ou badge plateforme détectée | `height: 28px`, `padding: 0 8px`, `border-radius: 6px` | Extrême gauche de la barre | `text-ink-muted` (idle), `bg-primary/15 text-primary` (valide), `text-status-error` (invalide) |
| **Champ `<input type="url">`** | Saisie / collage de l'URL | `flex: 1`, `min-height: 40px`, `font-size: 16px` (anti-zoom iOS) | Centre de la barre | `text-ink-primary`, `placeholder:text-ink-muted`, `font-body` |
| **Bouton "Coller" / Clear (`×`)** | Colle le presse-papier (si vide & supporté) ou vide l'input (si rempli) | `height: 36px`, `padding: 0 10px`, cible ≥ `24×24px` | Entre l'input et le CTA | `text-ink-secondary`, `hover:bg-surface-hover`, `font-body`, `13px` |
| **Bouton "Analyser"** | Soumission du formulaire (`type="submit"`) | `height: 40px`, `padding: 0 18px`, `border-radius: 10px` | Extrême droite de la barre | `bg-primary`, texte `var(--color-text-on-primary)` (contraste AAA/AA dans les deux modes) |
| **Message d'erreur** | Retour d'erreur inline 3 temps (`aria-live="polite"`) | `margin-top: 8px`, `max-width: 65ch`, `font-size: 13px` | Sous la barre d'input | `text-status-error`, icône `AlertCircle` `16×16px` |
| **Message de succès** | Confirmation brève avant bascule vers la vue d'analyse | `margin-top: 8px`, `font-size: 13px` | Sous la barre d'input | `text-status-success`, icône `CheckCircle2` `16×16px` |

---

## 4. États détaillés (les 8 obligatoires)

### 1. Idle (vide, placeholder)
- **Déclencheur** : Chargement initial ou après réinitialisation (`Esc` ou clic sur `×`).
- **Apparence visuelle** : Fond `bg-surface-card`, bordure `1px solid var(--color-border)`, `--shadow-card`. Bouton "Analyser" désactivé (`opacity-40`, `cursor-not-allowed`). Bouton "Coller" visible si l'API Clipboard est disponible.
- **Animation d'entrée** : Aucune (état stable au premier rendu).
- **Texte affiché** : Placeholder `"Collez un lien TikTok, YouTube ou Reels..."`, bouton `"Analyser"`, bouton `"Coller"`.

### 2. Focus (input actif)
- **Déclencheur** : Clic dans la barre d'input, tabulation (`Tab`) ou raccourci `Cmd/Ctrl+K` / CTA d'empty state.
- **Apparence visuelle** : Bordure passe à `var(--color-primary)`, anneau de focus externe `var(--focus-ring)` (`2px` gap `--color-bg` + `2px` `--color-primary`).
- **Animation d'entrée** : Transition `opacity` / `transform` sur l'indicateur interne, durée `150ms`, easing `cubic-bezier(0.23, 1, 0.32, 1)`.
- **Texte affiché** : Inchangé (saisie utilisateur ou placeholder).

### 3. URL valide (badge plateforme + bouton actif)
- **Déclencheur** : Validation locale réussie après debounce `300ms`, collage (`onPaste`) ou `onBlur` sur une URL correspondant aux domaines supportés.
- **Apparence visuelle** : L'icône `Link` se transforme en badge plateforme (ex. `TikTok`, `YouTube`, `Instagram`, `X`) sur fond `bg-primary/15` avec texte `text-primary` (en dark) ou `border-primary text-ink-primary` (contraste garanti). Bouton "Analyser" pleinement actif (`opacity-100`, `bg-primary`, texte `var(--color-text-on-primary)`). Le bouton "Coller" laisse place au bouton d'effacement `×` (`aria-label="Effacer le lien"`).
- **Animation d'entrée** : Apparition du badge plateforme via `opacity: 0 -> 1` et `transform: scale(0.95) -> scale(1)`, durée `150ms`, easing `cubic-bezier(0.23, 1, 0.32, 1)`.
- **Texte affiché** : Badge `"TikTok"` / `"YouTube"` / `"Instagram"` / `"Facebook"` / `"X"`, CTA `"Analyser"`.

### 4. URL invalide (message d'erreur Nielsen)
- **Déclencheur** : Perte de focus (`onBlur`) ou tentative de soumission (`Enter` / clic "Analyser") avec une URL malformée, vide à la soumission, ou hors domaines supportés, ou erreur réseau/SSRF renvoyée par l'API.
- **Apparence visuelle** : Bordure `var(--color-status-error)`, icône `AlertCircle` à gauche. Message structuré en 3 temps affiché sous la barre.
- **Animation d'entrée** : `opacity: 0 -> 1` + `transform: translateY(-4px) -> translateY(0)`, durée `200ms`, easing `cubic-bezier(0.23, 1, 0.32, 1)`.
- **Texte affiché** : Message exact selon le cas (cf. Section 5).

### 5. URL en cours de validation (spinner inline debounce)
- **Déclencheur** : Saisie active (`onChange`) déclenchant le timer de debounce `300ms`. Pour respecter la règle anti-flicker (`150ms` délai avant affichage), aucun spinner n'apparaît avant `150ms` d'attente.
- **Apparence visuelle** : Micro-indicateur discret (`Loader2` `14×14px` en rotation continue, `text-ink-muted`) à la place du badge tant que l'évaluation de l'URL est en cours. **Aucune bordure rouge** n'est affichée pendant cette phase (pas de validation agressive au `keystroke`).
- **Animation d'entrée** : `opacity: 0 -> 1` (`100ms`), rotation continue `1s linear infinite` sur l'icône.
- **Texte affiché** : Aucun texte supplémentaire.

### 6. Loading (analyse en cours / soumission POST)
- **Déclencheur** : Clic sur "Analyser" ou touche `Enter` avec URL valide, pendant l'appel `POST /api/v1/jobs`.
- **Apparence visuelle** : L'input passe en `readOnly` (la sélection/copie du lien reste possible), opacité de saisie atténuée (`text-ink-secondary`). Le bouton "Analyser" reste verrouillé (`disabled`, `aria-busy="true"`), conserve sa largeur stable et affiche le spinner `Loader2` + libellé actif.
- **Animation d'entrée** : Bouton `:active` `transform: scale(0.98)` (`100ms`), puis transition du contenu du bouton (`opacity`, `120ms`).
- **Texte affiché** : `"Analyse en cours..."`

### 7. Success (redirection vers la vue d'analyse)
- **Déclencheur** : Réponse `202 Accepted` reçue de `POST /api/v1/jobs` avec `job_id` valide.
- **Apparence visuelle** : Bordure repasse en `var(--color-status-success)`, bref message de confirmation sous la barre avant transition vers le suivi temps réel WebSocket.
- **Animation d'entrée** : `opacity: 0 -> 1` + `transform: translateY(-4px) -> translateY(0)`, durée `150ms`, easing `cubic-bezier(0.23, 1, 0.32, 1)`.
- **Texte affiché** : `"Analyse lancée. Connexion au suivi temps réel..."`

### 8. Disabled (si un autre job est déjà en cours)
- **Déclencheur** : Prop `disabled={true}` passée par le parent lorsqu'un job actif occupe déjà la station d'analyse.
- **Apparence visuelle** : Conteneur global atténué (`opacity-60`), input `disabled`, boutons "Coller" et "Analyser" `disabled` (`cursor-not-allowed`).
- **Animation d'entrée** : Transition `opacity` `150ms`, easing `cubic-bezier(0.23, 1, 0.32, 1)`.
- **Texte affiché** : Placeholder `"Une analyse est déjà en cours..."`, bouton `"Analyser"`.

---

## 5. Textes exacts

| Élément | Texte exact |
|---|---|
| **Tab 1** | `URL` |
| **Tab 2** | `Upload` + badge `Bientôt` |
| **Placeholder input** | `Collez un lien TikTok, YouTube ou Reels...` |
| **Placeholder input (disabled)** | `Une analyse est déjà en cours...` |
| **Bouton Coller (sans domaine connu)** | `Coller` |
| **Bouton Coller (domaine détecté en clipboard si lu)** | `Coller ({plateforme})` — ex. `Coller (TikTok)` |
| **Bouton Effacer** | Icône `X` (`aria-label="Effacer le lien"`) |
| **Bouton Analyser (idle / prêt)** | `Analyser` |
| **Bouton Analyser (loading)** | `Analyse en cours...` |
| **Erreur : URL vide à la soumission** | `Aucun lien saisi. Le champ est vide. Collez une URL TikTok, YouTube, Instagram, Facebook ou X pour lancer l'analyse.` |
| **Erreur : URL malformée** | `Lien incomplet ou invalide. L'adresse saisie ne commence pas par https:// ou http://. Vérifiez le lien copié puis réessayez.` |
| **Erreur : Domaine non supporté** | `Domaine non pris en charge. Vidéalithe analyse actuellement TikTok, YouTube, Instagram, Facebook et X. Collez un lien issu de l'une de ces plateformes.` |
| **Erreur : Backend indisponible (5xx / réseau)** | `Service indisponible. Le serveur d'analyse ne répond pas actuellement. Réessayez dans 30 secondes.` |
| **Erreur : Clipboard refusé** | *(Pas d'erreur bloquante — bouton "Coller" masqué ou infobulle discrète : `"Accès au presse-papier bloqué. Utilisez Ctrl+V pour coller."`)* |
| **Succès** | `Analyse lancée. Connexion au suivi temps réel...` |
| **Aria-labels** | Input : `"URL de la vidéo à analyser"` · Tablist : `"Mode d'importation vidéo"` · Tab URL : `"Importer depuis une URL"` · Tab Upload : `"Importer un fichier local (bientôt disponible)"` · Bouton Coller : `"Coller le lien depuis le presse-papier"` · Bouton Analyser : `"Lancer l'analyse de la vidéo"` |

---

## 6. Animations

> **Règle matérielle stricte** : Uniquement `transform` et `opacity`. Zéro animation sur `width`, `height`, `top`, `left`, `margin`, `padding`. Désactivation globale sous `@media (prefers-reduced-motion: reduce)`.

| Élément | Propriétés | Durée | Easing | Déclencheur |
|---|---|---|---|---|
| **Focus ring / indicateur actif** | `opacity`, `transform` | `150ms` | `cubic-bezier(0.23, 1, 0.32, 1)` | `focus-visible` / `focus-within` |
| **Transition pilule Tabs** | `transform` (`translateX`) | `250ms` | `cubic-bezier(0.23, 1, 0.32, 1)` | Changement d'onglet actif |
| **Badge plateforme** | `opacity`, `transform` (`scale(0.95) -> scale(1)`) | `150ms` | `cubic-bezier(0.23, 1, 0.32, 1)` | Détection d'un domaine valide |
| **Message d'erreur / succès** | `opacity`, `transform` (`translateY(-4px) -> 0`) | `200ms` | `cubic-bezier(0.23, 1, 0.32, 1)` | Passage en état `error` ou `success` |
| **Bouton hover** | `opacity`, `background-color` (via `@media (hover: hover)`) | `100ms` | `cubic-bezier(0.23, 1, 0.32, 1)` | Survol pointeur |
| **Bouton active** | `transform` (`scale(0.98)`) | `100ms` | `cubic-bezier(0.23, 1, 0.32, 1)` | Pression clic (`:active`) |
| **Spinner loading** | `transform` (`rotate(0deg) -> rotate(360deg)`) | `900ms` | `linear` (`infinite`) | État `validating` (>150ms) ou `loading` |

### Proposition d'amélioration UI inspirée du skill (`emil-motion.md` & `rauno-interactivity.md`)
1. **Indicateur de tab glissant (Shared Tab Indicator)** : Au lieu d'un simple saut de fond entre les onglets `URL` et `Upload`, une pilule d'arrière-plan (`bg-surface-card`) se déplace en `transform: translateX(...)` sur `250ms` (`cubic-bezier(0.23, 1, 0.32, 1)`).
   - *Raison* : Établit la continuité spatiale (règle n°3 de Troiscoups / `emil-motion.md`) sans animer de propriétés de layout, tout en offrant un repère tactile immédiat lorsque l'onglet Upload sera activé en J2b.
2. **Morphing discret de l'icône `Link` vers le badge plateforme** : Dès que le domaine est reconnu (`tiktok.com`, `youtube.com`, etc.), la puce apparaît à `scale(0.95) -> scale(1)` (`150ms`) sans décaler le champ texte grâce à une zone icône alignée.
   - *Raison* : Confirme instantanément à l'utilisateur que son lien est compris par Vidéalithe avant même de cliquer sur "Analyser", réduisant l'incertitude cognitive.

---

## 7. Tokens utilisés (Light + Dark)

| Catégorie | Token CSS | Classe Tailwind | Usage dans `UrlInputBar` |
|---|---|---|---|
| **Fond page & texte bouton** | `--color-bg`, `--color-text-on-primary` | `bg-bg`, `text-[var(--color-text-on-primary)]` | Canvas environnant et texte du CTA primaire (`8.68:1` en dark, `6.42:1` en light) |
| **Fond switcher** | `--color-surface-base` | `bg-surface-base` | Fond du conteneur `role="tablist"` |
| **Fond barre / tab actif** | `--color-surface-card` | `bg-surface-card` | Fond de la barre d'input et de l'onglet actif |
| **Survol** | `--color-surface-hover` | `hover:bg-surface-hover` | Bouton "Coller", bouton Effacer `×`, badge `"Bientôt"` |
| **Bordures** | `--color-border` | `border-border` | Bordure de la barre en état idle |
| **Bordure subtile** | `--color-border-subtle` | `border-border-subtle` | Bordure du `tablist` |
| **Focus / Accent** | `--color-primary` | `border-primary`, `bg-primary` | Focus ring, bouton CTA "Analyser", badge actif (dark) |
| **Encre principale** | `--color-text-primary` | `text-ink-primary` | URL saisie, onglet actif, titre |
| **Encre secondaire** | `--color-text-secondary` | `text-ink-secondary` | Bouton "Coller", texte d'input en `readOnly` |
| **Encre atténuée** | `--color-text-muted` | `text-ink-muted` | Placeholder, icône `Link` idle, onglet Upload désactivé |
| **Erreur** | `--color-status-error` | `border-status-error`, `text-status-error` | Bordure et message d'erreur Nielsen |
| **Succès** | `--color-status-success` | `border-status-success`, `text-status-success` | Bordure et message de confirmation `202` |
| **Ombres & Rayon** | `--shadow-card`, `--focus-ring` | `rounded-md` (10px), `rounded-lg` (14px) | Élévation de la barre et anneau de focus accessible |

---

## 8. Accessibilité

- **`role="tablist"`** sur le conteneur des onglets (`aria-label="Mode d'importation vidéo"`).
- **`role="tab"`** sur chaque onglet, avec `aria-selected="true|false"` et `aria-disabled="true"` sur l'onglet Upload.
- **`role="tabpanel"`** sur le panneau contenant le formulaire URL, relié via `aria-labelledby`.
- **`aria-label="URL de la vidéo à analyser"`** (et `<label className="sr-only" htmlFor="video-url-input">`) sur l'input.
- **`aria-describedby="url-input-error"`** lié dynamiquement au conteneur de message d'erreur lorsque présent.
- **`aria-invalid={hasError ? "true" : "false"}`** sur l'input.
- **`aria-live="polite"`** sur le bloc de message d'erreur / succès (annonce aux lecteurs d'écran sans interrompre la lecture en cours).
- **Navigation clavier** :
  - `Tab` / `Shift+Tab` entre les onglets, l'input, le bouton "Coller"/"Effacer" et le bouton "Analyser".
  - `Enter` dans l'input soumet le formulaire (`onSubmit`).
  - `Escape` vide l'input et réinitialise l'erreur éventuelle.
- **Focus visible ≥ 2px** via `.focus-ring` (`--focus-ring`) sur tous les contrôles interactifs.
- **Input mobile** : `font-size: 16px` (`text-base`) sur l'input pour bloquer le zoom intempestif sur iOS Safari, sans `autoFocus` sur mobile.

---

## 9. Cas limites & Précisions techniques

### 9.1 Articulation Cycle de Vie : `onChange` vs Debounce `300ms` vs `onBlur`
Pour éviter tout conflit entre l'effacement immédiat de l'erreur et le timer de validation retardé :
1. **`onChange` (frappe utilisateur)** :
   - Efface **immédiatement** tout message d'erreur visible (`error = null`) pour donner un feedback positif instantané.
   - Annule (`clearTimeout`) tout timer de debounce en cours.
   - Si la chaîne est vide : réinitialise le badge plateforme et désactive le CTA.
   - Sinon : démarre un timer `300ms` qui exécute uniquement la **détection silencieuse** (détection de plateforme pour afficher le badge et activer/désactiver le bouton "Analyser" — sans jamais afficher d'erreur rouge pendant la frappe).
2. **`onBlur` (perte de focus) & `onSubmit` (`Enter` / clic "Analyser")** :
   - Annule immédiatement le timer debounce `300ms` pour éviter une double exécution tardive.
   - Si l'input est non vide et invalide : déclenche l'affichage du message d'erreur Nielsen en 3 temps.
3. **`onPaste` (collage via `Ctrl/Cmd+V` ou menu contextuel)** :
   - Remplace la valeur existante si tout était sélectionné ou si déclenché via le bouton "Coller" (remplacement complet, jamais de concaténation).
   - Annule le debounce et évalue immédiatement la plateforme (car un collage est une action atomique complète, pas une frappe partielle).

### 9.2 Lecture du presse-papier (`navigator.clipboard.readText()`)
- L'API `navigator.clipboard.readText()` exige un contexte sécurisé (`https://` ou `http://localhost` / `127.0.0.1`) et une permission explicite du navigateur.
- **Détection & repli gracieux** :
  - Vérifier la présence de `navigator?.clipboard?.readText` au montage. Si indisponible (contexte HTTP non sécurisé ou navigateur restreint), masquer le bouton "Coller" plutôt que d'afficher un bouton cassé.
  - Lors du clic sur "Coller", exécuter `await navigator.clipboard.readText()` dans un `try/catch` :
    - Si l'utilisateur refuse la permission (`NotAllowedError`) ou si l'API échoue silencieusement : ne pas afficher d'erreur bloquante ; focaliser l'input et afficher un hint non intrusif (`"Utilisez Ctrl+V pour coller votre lien"`), en laissant `Ctrl/Cmd+V` et le menu contextuel natif 100% opérationnels.
    - Si le presse-papier contient déjà du texte lors du collage via le bouton "Coller", **remplacer** intégralement la valeur de l'input (jamais concaténer).

### 9.3 Autres cas limites
- **URL vide + clic sur "Analyser"** : bouton désactivé en UI (`disabled`), et garde dans `onSubmit` si déclenché par `Enter` → affiche l'erreur Nielsen `"Aucun lien saisi..."` sans requête HTTP.
- **URL malformée (`"abc"`)** : validation au `blur` ou `submit`, pas pendant la frappe.
- **Domaine non supporté (`"https://example.com/video.mp4"`)** : erreur spécifique listant les domaines acceptés.
- **Backend down / timeout réseau** : erreur Nielsen `"Service indisponible. Le serveur d'analyse ne répond pas actuellement. Réessayez dans 30 secondes."` avec conservation de l'URL saisie pour permettre un réessai en un clic.
- **Copier-coller rapide multiple** : le `clearTimeout` sur le debounce `300ms` garantit qu'un seul calcul s'exécute sur la dernière valeur collée.
- **Input `readOnly` pendant `loading`** : l'utilisateur peut toujours sélectionner et copier l'URL en cours d'analyse.

---

## 10. Inspirations (depuis le skill)

- **Structure d'erreur en 3 temps & élimination des patterns hostiles** : `ux-writing/references/jakob-nielsen-errors.md` (Constat, Raison, Action corrective ; validation au `blur`, jamais au `keystroke`).
- **Ton sobre & anti-jargon** : `ux-writing/SKILL.md` et `frontend/quality-charter.md`.
- **Physique des courbes & échelles de durée** : `ui-craft/references/emil-motion.md` (`cubic-bezier(0.23, 1, 0.32, 1)`, `< 120ms` micro, `150–300ms` composants, `transform`/`opacity` uniquement, pas de `scale(0)`).
- **Interactivité, formulaires & mobile** : `ui-craft/references/rauno-interactivity.md` (`<form>`, `font-size: 16px` sur input, `@media (hover: hover)`).
- **Anti-Slop** : `creative/references/anti-slop-visual-engineering.md` (icônes `lucide-react`, zéro emoji décoratif, zéro gradient générique).
- **Accessibilité WCAG 2.2 AA** : `accessibility/SKILL.md` (focus visible ≥ `2px`, cibles ≥ `24×24px`, `aria-live="polite"`, navigation clavier complète).
