# Blueprint : BatchMode (UrlInputBar onglet Batch + BatchProgressBar)

## 1. Objectif
Permettre d'analyser plusieurs vidéos (jusqu'à 50 liens URL ou 20 fichiers locaux) en une seule soumission, avec exécution **strictement séquentielle** côté serveur (adaptée aux CPU 2 cœurs type Intel i7-2620M, sans parallélisme), suivi de progression temps réel résilient au rechargement/fermeture d'onglet, et export d'un rapport **JSON agrégé** prêt à être fourni à Gemini pour l'extraction de patterns de motion design.

---

## 2. Wireframes ASCII

### État 1 : `Batch URLs vide`
```text
+----------------------------------------------------------------------+
|  [ URL ]  [ Upload ]  [• Batch ]                                     |
+----------------------------------------------------------------------+
|  Analyser en lot                                                     |
|  [• Liens ]  [ Fichiers ]                                            |
|                                                                      |
|  Collez vos liens (un par ligne)                                     |
|  +----------------------------------------------------------------+  |
|  | https://www.tiktok.com/@compte/video/...                       |  |
|  |                                                                |  |
|  |                                                                |  |
|  +----------------------------------------------------------------+  |
|  Une URL par ligne (max 50) · 0 URL détectée                         |
|                                                                      |
|                                         [ Analyser tout (0) ] (dis.) |
+----------------------------------------------------------------------+
```

### État 2 : `Batch URLs rempli` (12 URLs valides)
```text
+----------------------------------------------------------------------+
|  [ URL ]  [ Upload ]  [• Batch ]                                     |
+----------------------------------------------------------------------+
|  Analyser en lot                                                     |
|  [• Liens ]  [ Fichiers ]                                            |
|                                                                      |
|  Collez vos liens (un par ligne)                                     |
|  +----------------------------------------------------------------+  |
|  | https://www.tiktok.com/@bymarcoperez/video/7401...             |  |
|  | https://www.tiktok.com/@bymarcoperez/video/7402...             |  |
|  | ... (10 autres lignes)                                         |  |
|  +----------------------------------------------------------------+  |
|  12 URL(s) détectée(s) · Traitement séquentiel (~24 min estimées)    |
|                                                                      |
|                                             [ Analyser tout (12) ]   |
+----------------------------------------------------------------------+
```

### État 3 : `Batch Fichiers` (multi-fichiers)
```text
+----------------------------------------------------------------------+
|  [ URL ]  [ Upload ]  [• Batch ]                                     |
+----------------------------------------------------------------------+
|  Analyser en lot                                                     |
|  [ Liens ]  [• Fichiers ]                                            |
|                                                                      |
|  +----------------------------------------------------------------+  |
|  |                    [ Icône Upload ]                            |  |
|  |             Déposez vos vidéos ou parcourez                    |  |
|  |        MP4, MOV, WebM, MKV, AVI · 500 Mo max / fichier         |  |
|  +----------------------------------------------------------------+  |
|  3 fichier(s) sélectionné(s) (max 20)                                |
|  - clip_01.mp4 (42 Mo)                                         [ X ] |
|  - clip_02.mov (118 Mo)                                        [ X ] |
|  - clip_03.mp4 (29 Mo)                                         [ X ] |
|                                                                      |
|                                              [ Analyser tout (3) ]   |
+----------------------------------------------------------------------+
```

### État 4 : `Batch en cours` (`BatchProgressBar`)
```text
+----------------------------------------------------------------------+
|  Analyse en lot #b8f1a204                                            |
|  3/12 analysées (25%)                                                |
|  [========>---------------------------------------------]            |
|                                                                      |
|  +----------------------------------------------------------------+  |
|  | [✓] 1. @bymarcoperez — Intro kinetic typography    COMPLETED   |  |
|  | [✓] 2. @bymarcoperez — Hook 3 secondes             COMPLETED   |  |
|  | [✓] 3. @bymarcoperez — Transition whip pan         COMPLETED   |  |
|  | [↻] 4. @bymarcoperez — Breakdown couleurs          RUNNING     |  |
|  | [•] 5. @bymarcoperez — Outro CTA                   QUEUED      |  |
|  | ... (liste scrollable, max-h-80, overflow-y-auto)              |  |
|  +----------------------------------------------------------------+  |
|  Traitement séquentiel en cours · Vous pouvez fermer cet onglet      |
+----------------------------------------------------------------------+
```

### État 5 : `Batch terminé`
```text
+----------------------------------------------------------------------+
|  Analyse en lot #b8f1a204                                            |
|  12/12 analysées (100%)                                              |
|  [======================================================]            |
|                                                                      |
|  +----------------------------------------------------------------+  |
|  | [✓] 1. @bymarcoperez — Intro kinetic typography    COMPLETED   |  |
|  | [✓] 2. @bymarcoperez — Hook 3 secondes             COMPLETED   |  |
|  | ...                                                            |  |
|  | [✓] 12. @bymarcoperez — Reel final                 COMPLETED   |  |
|  +----------------------------------------------------------------+  |
|                                                                      |
|  [ Nouvelle analyse ]                  [ Exporter le rapport JSON ]  |
+----------------------------------------------------------------------+
```

---

## 3. Structure

### Intégration dans `UrlInputBar`
- Ajout d'un **3ème onglet** `Batch` après `URL` et `Upload`.
- L'onglet `Batch` contient un titre `"Analyser en lot"` et deux sous-onglets (`Sub-tabs`) :
  - **`Liens`** : `<textarea>` multi-lignes avec parsing et validation URL ligne par ligne (lignes vides ignorées, doublons signalés ou dédupliqués).
  - **`Fichiers`** : zone de dépôt drag & drop + `<input type="file" multiple>` réutilisant les règles d'extensions/taille d'`UploadTab`.
- Bouton principal `"Analyser tout ({n})"` (`disabled` si `n === 0` ou si erreur bloquante de validation).
- Après soumission réussie (`POST /api/v1/batches` ou `POST /api/v1/batches/upload`), stockage de `batch_id` dans `localStorage` (TTL 24 h) et bascule vers le composant `BatchProgressBar`.

### Composant `BatchProgressBar`
- En-tête : identifiant court du lot + compteur global `{completed}/{total} analysées ({percent}%)`.
- Barre de progression déterminée (`scaleX`).
- Liste scrollable des jobs (`max-h-80 overflow-y-auto`) affichant pour chaque vidéo : numéro d'ordre, titre ou URL tronquée, badge de statut et raison d'erreur éventuelle.
- Pied de carte : bouton `"Exporter le rapport JSON"` (actif dès qu'au moins un job est `COMPLETED`, ou en fin de lot) et `"Nouvelle analyse"`.

---

## 4. États détaillés

### Statuts d'un job individuel
| Statut | Couleur / Token | Icône Lucide | Comportement |
|---|---|---|---|
| `QUEUED` | `text-ink-muted`, `border-border` | Point / `Clock` | En attente dans la file séquentielle |
| `RUNNING` | `text-primary`, `border-primary` | `Loader2` (rotation `900ms`) | Job actuellement exécuté par le worker |
| `COMPLETED` | `text-status-success`, `border-status-success` | `CheckCircle2` | Résultat inclus dans l'export JSON agrégé |
| `FAILED` | `text-status-error`, `border-status-error` | `AlertCircle` | Affiche `Échec — {raison Nielsen}`, n'interrompt pas les suivants |

### Statuts du batch global
- `QUEUED` → lot créé, aucun job démarré.
- `RUNNING` → traitement séquentiel en cours (`0` à `total - 1` terminés), mise à jour progressive (`3/12` + pourcentage).
- `COMPLETED` → tous les jobs ont atteint `COMPLETED`.
- `PARTIAL_FAILED` → lot terminé avec au moins 1 `COMPLETED` et au moins 1 `FAILED`.
- `FAILED` → tous les jobs ont échoué (`0` `COMPLETED`).

---

## 5. Textes exacts
- **Titre** : `"Analyser en lot"`
- **Mode Liens** : `"Collez vos liens (un par ligne)"`
- **Hint Mode Liens** : `"Une URL par ligne (max 50)"`
- **Mode Fichiers** : `"Déposez vos vidéos ou parcourez"`
- **Compteur** : `"{n} URL(s) détectée(s)"` / `"{n} fichier(s) sélectionné(s)"`
- **Bouton soumission** : `"Analyser tout ({n})"`
- **Progression globale** : `"{completed}/{total} analysées ({percent}%)"`
- **Erreur job individuel** : `"Échec — {raison Nielsen}"`
- **Erreur lot complet** : `"Aucun job n'a pu être traité"`
- **Limites** : `"Maximum 50 liens par lot"` / `"Maximum 20 fichiers par lot"`
- **Bouton export** : `"Exporter le rapport JSON"`

---

## 6. Animations
- **Apparition des lignes de jobs** : entrée `opacity: 0 → 1` et `translateY(6px → 0)` avec stagger de `50ms` par ligne (plafonné ou désactivé si `> 20` lignes visibles pour éviter tout lag).
- **Barre de progression** : animation par `transform: scaleX(...)` avec `transform-origin: left` (jamais `width`), transition `250ms cubic-bezier(0.23, 1, 0.32, 1)`.
- **Statut `RUNNING`** : icône spinner en rotation continue `900ms linear infinite` (`transform: rotate(...)` uniquement).
- **Accessibilité mouvement** : respect strict de `@media (prefers-reduced-motion: reduce)` (`motion-reduce:transition-none`, `motion-reduce:animate-none`).

---

## 7. Tokens
- **Surfaces** : `bg-surface-card`, `bg-surface-base`, `bg-surface-hover`
- **Bordures** : `border-border`, `border-primary`, `border-status-error`, `border-status-success`
- **Textes** : `text-ink-primary`, `text-ink-secondary`, `text-ink-muted`
- **Accents & états** : `text-primary`, `text-status-error`, `text-status-success`
- **Élévation & focus** : `shadow-[var(--shadow-card)]` (`shadow-card`), `.focus-ring`

---

## 8. A11Y
- **Textarea (Mode Liens)** : `aria-label="Liens des vidéos à analyser"`
- **Drop zone (Mode Fichiers)** : `role="button"`, `tabIndex={0}`, `aria-label="Déposer plusieurs fichiers vidéo"`
- **Liste des jobs** : `role="list"` sur le conteneur, `role="listitem"` sur chaque ligne de job
- **Barre de progression** : `role="progressbar"`, `aria-valuenow={percent}`, `aria-valuemin={0}`, `aria-valuemax={100}`
- **Compteur global** : `aria-live="polite"` sur `"{completed}/{total} analysées ({percent}%)"`
- **Erreurs de jobs / validation** : `role="alert"` sur les messages d'erreur

---

## 9. Cas limites
- **0 URL / 0 fichier** → bouton `"Analyser tout (0)"` désactivé (`disabled`).
- **> 50 URLs** → bloquer la soumission avec le message `"Maximum 50 liens par lot"`.
- **> 20 fichiers** → bloquer la soumission avec le message `"Maximum 20 fichiers par lot"`.
- **> 500 Mo par fichier (ou format non supporté)** → rejeter le fichier concerné avec message explicite (réutilisation de la logique de validation d'`UploadTab`).
- **URL invalide dans le textarea** → surligner la ou les lignes invalides en rouge (`border-status-error` / `text-status-error`), afficher le numéro de ligne et bloquer la soumission.
- **Un job échoue (ex. TikTok privé, vidéo supprimée)** → marquer ce job en `FAILED` avec `"Échec — {raison Nielsen}"` et poursuivre séquentiellement les jobs suivants.
- **Tous les jobs échouent** → afficher le message global `"Aucun job n'a pu être traité"` (`role="alert"`) et désactiver l'export JSON.
- **Fermeture de l'onglet pendant le batch** → le traitement séquentiel continue côté serveur ; `batch_id` et `createdAt` sont persistés dans `localStorage` (TTL 24 h).
- **Reprise après rechargement** → au montage de `App`, si un `batch_id` valide (< 24 h) est présent dans `localStorage`, reprendre l'affichage de `BatchProgressBar` et rouvrir la connexion WebSocket sur `/api/v1/ws/batches/{batch_id}` (avec fallback polling HTTP).

---

## 10. Inspirations
- `states/ui-states-management.md` : progression déterminée, états explicites (`QUEUED` / `RUNNING` / `COMPLETED` / `FAILED` / `PARTIAL_FAILED`).
- `ux-writing/jakob-nielsen-errors.md` : messages d'erreur en 3 temps (quoi, pourquoi, comment corriger).
- `file-uploads/` : validation multi-fichiers stricte (type MIME/extension, taille max 500 Mo, quota max 20 fichiers).
- `ui-craft/emil-motion.md` : courbes `cubic-bezier(0.23, 1, 0.32, 1)`, animations exclusivement sur `transform` et `opacity`.
