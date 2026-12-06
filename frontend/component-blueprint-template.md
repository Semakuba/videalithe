# Blueprint : <NomDuComposant>

## Objectif
<1 phrase décrivant le rôle exact du composant>

## Wireframe ASCII
```text
+--------------------------------------------------+
|  <En-tête / Label>                               |
|  [ Contenu / Zone d'action ]                     |
+--------------------------------------------------+
```

## États
- **Idle** : ...
- **Hover** : ...
- **Focus** : ... (`.focus-ring` visible)
- **Active** : ...
- **Disabled** : ...
- **Loading** : ... (anti-flicker 150ms / 300ms min)
- **Empty** : ... (constat + explication + CTA)
- **Error** : ... (structure 3 temps Nielsen + sortie)

## Textes exacts
- **Placeholder** : ...
- **Label** : ...
- **CTA** : ...
- **Error message** : ...
- **Empty message** : ...
- **Loading message** : ...

## Animations
- `[élément]` : durée=`XXXms`, easing=`cubic-bezier(0.23, 1, 0.32, 1)`, propriétés=`[transform, opacity]`

## Tokens utilisés (light + dark)
- `bg` : `bg-bg` / `bg-surface-card` (`--color-bg` / `--color-surface-card`)
- `border` : `border-border` (`--color-border`)
- `text` : `text-ink-primary` / `text-ink-secondary` (`--color-text-primary` / `--color-text-secondary`)
- `accent` : `text-primary` / `bg-primary` (`--color-primary`)

## Accessibilité
- `aria-label` : ...
- `role` : ...
- `tabindex` : ...
- Navigation clavier : ...

## Cas limites
- ...

## Inspirations
- [Référence extraite de `frontend-skill-analysis.md` ou `quality-charter.md`]
