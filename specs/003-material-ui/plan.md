# Plan 003 — Passage à Material UI et CSP à nonce (front)

Spec : [spec.md](spec.md) · Tâches : [tasks.md](tasks.md) · Suivi : [tracking.md](tracking.md)

## 1. Dépendances (lues le 2026-12-09)

`@mui/material` 9.6.0 (`npm view @mui/material dist-tags` : `latest`), `@emotion/react`
11.14.0, `@emotion/styled` 11.14.1, `@emotion/cache` 11.14.0. Pairs de MUI : React `^19`
admis (`npm view @mui/material peerDependencies`). Pas de `@mui/icons-material` : aucune icône
n'est nécessaire (les icônes d'`Alert` sont internes à MUI).

Sources lues dans `node_modules/@mui/material` 9.6.0 :
- `TextField/TextField.js` : l'aide a l'id `${id}-helper-text`, reliée par `aria-describedby`
  (l'id ne se surcharge pas) ; `select` + `slotProps.select.native` garde un `<select>` avec
  `htmlFor` ; `slotProps.inputLabel.shrink` fixe aussi `notched` en variante `outlined`.
- `@mui/utils/resolveProps` : les `slotProps` par défaut du thème se fusionnent clé par clé
  avec ceux du composant (un `slotProps.htmlInput` local n'efface pas `inputLabel.shrink`).
- `TableCell` : cellule d'en-tête rendue en `th` avec `scope="col"`.

## 2. Thème — `src/app/theme.ts`

Seul fichier où une couleur s'écrit (AC-32). Palette IONA : primaire `#5B2D8B`, foncé
`#47236D`, clair `#F4EFF9`, fond blanc, texte `#1A1A2E` / `#555566`, filet `#E5E7EB`, erreur
`#B42318` (6,5:1 sur blanc), orange `#F28C28` réservé au badge « À planifier » (bordure, jamais
du texte : 2,5:1). Police Plus Jakarta Sans (`@fontsource`, auto-hébergée). Rayon 6 px, aucune
ombre (`AppBar` et `Paper` à `elevation 0`), pas d'ondulation (`disableRipple`), focus visible
par contour de 2 px en couleur primaire (`MuiCssBaseline`). Défauts : `TextField` `small`,
pleine largeur, libellé toujours au-dessus (`shrink`), `select` natif ; boutons sans majuscules.

`theme.css` est supprimé : `CssBaseline` remplace la remise à zéro, la mise en page passe
par `sx`/`Box`/`Stack`.

## 3. Composants

| Avant | Après |
|---|---|
| `Layout` (barre, `NavLink`) | `AppBar` + `Toolbar` + `Button component={NavLink}` (classe `active`), `Container` |
| `shared/ui/Field` | supprimé : `TextField` (`label`, `error`, `helperText`) |
| `<select>` | `TextField select` natif |
| `ErrorMessage` | `Alert severity="error"` (`role="alert"`, texte = `detail` ou message générique) |
| `StaleVersionNotice` | `Alert` avec `action` « Recharger » |
| `Loading` | `role="status"` + `CircularProgress` (`aria-hidden`) + texte |
| `EmptyState` | `Typography` `text.secondary` |
| `StatusBadge`, état artisan | `Chip` (libellé texte ; la couleur ne fait que doubler), tons partagés dans `shared/ui/badgeTones.ts` |
| `.page-header` (4 écrans) | `shared/ui/PageHeader.tsx` (h1, élément voisin, actions, filet) |
| tables | `Table`, `TableHead`, `TableRow hover`, `TableCell` ; lien de référence étendu à la ligne (`::after`) |
| `Pagination` | `Pagination` MUI (1-based ↔ `page` 0-based de l'API), libellés « Précédent », « Suivant », « Page n » |
| boutons | `Button` : `contained` pour l'action dominante, `outlined` sinon, `text` pour « Fermer » |

Inchangés : `client.ts`, `labels.ts`, `useDebouncedValue`, `useSlotHold`, `validation.ts`,
`listParams.ts`, hooks d'API.

## 4. CSP à nonce

- `index.html` : `<meta property="csp-nonce" content="__CSP_NONCE__" />`.
- `nginx.conf`, `location /` : `sub_filter '__CSP_NONCE__' $request_id; sub_filter_once off;`
  (types par défaut : `text/html` seulement). En-tête : `style-src 'self' 'nonce-$request_id'`.
  `$request_id` : 128 bits aléatoires par requête, identique entre l'en-tête et le corps d'une
  même requête (y compris après la redirection interne de `try_files` vers `/index.html`).
  `sub_filter` efface `ETag` et `Last-Modified` : pas de `304` qui resservirait un ancien nonce.
  `gzip` s'applique après `sub_filter` (filtres de sortie) : pas d'interférence.
- `src/app/emotionCache.ts` : `createNonceCache()` lit la balise et crée le cache Emotion
  (`createCache({ key: 'css', nonce })`), fourni par `CacheProvider` dans `main.tsx`.
- `script-src 'self'` inchangé ; React pose les styles en ligne par le CSSOM (non soumis à CSP).

## 5. Tests

- `src/test/render.tsx` rend sous `ThemeProvider` (thème réel) ; `pointerEventsCheck` coupé :
  MUI pose `pointer-events: none` sur un bouton désactivé, le clic de test part quand même
  pour prouver l'attribut `disabled` et la garde (AC-22).
- AC-30 : `src/app/emotionCache.test.tsx` (balise méta posée, rendu d'un `Button`, nonce sur
  chaque `style[data-emotion]`).
- AC-31 : `src/app/csp.test.ts` lit `nginx.conf` et `index.html` en `?raw` (pas de types
  Node dans le code applicatif) — garde de configuration ;
  preuve d'exécution par `curl` sur l'image Docker, dans le suivi.
- AC-32 : `src/app/theme.test.ts` parcourt `src/` (`import.meta.glob`, `?raw`).

## 6. Taille du bundle

Avant : 374,45 kB (117,15 kB gzip). Après : 632 kB (197,5 kB gzip), avertissement Vite
« chunk > 500 kB » laissé visible. `TextField` importe toute la pile `Select` non native
(`Menu`, `Popover`, `Modal`, piège à focus) et les variantes `Filled`/`Standard` même
inutilisées. Pistes si la taille compte : champ composé (`FormControl` + `OutlinedInput` +
`NativeSelectInput`), ou découpage par route (`lazy`). Non fait : outil interne, réseau de magasin.
- AC-33 : `src/app/a11y.test.tsx` parcourt les champs des trois écrans.
