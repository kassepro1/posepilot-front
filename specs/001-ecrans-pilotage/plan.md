# Plan 001 — Écrans de pilotage

Spec : [spec.md](spec.md) · Tâches : [tasks.md](tasks.md) · Suivi : [tracking.md](tracking.md)

## 1. Stack

- React 19, Vite 8, TypeScript strict, React Router 8, TanStack Query 5.
- CSS simple avec variables (`src/app/theme.css`), aucune bibliothèque de composants.
- Tests : Vitest, Testing Library, `fetch` remplacé par `vi.stubGlobal` (pas de MSW).
- **Versions à lire, pas à deviner** : avant de fixer une version dans `package.json`
  (Node exigé par Vite 8, API de React Router 8), lire la doc officielle et noter la
  source dans le suivi.

Scripts npm attendus par la CI (noms contractuels) : `dev`, `build`, `lint`,
`typecheck` (`tsc --noEmit`), `test` (`vitest run`).

## 2. Architecture

```
src/
├── main.tsx
├── app/                 routes.tsx, queryClient.ts, Layout.tsx, NotFoundPage.tsx, theme.css (main.tsx monte les providers)
├── shared/
│   ├── api/             client.ts (seul appelant de fetch), ApiError.ts, types.ts (enums, Artisan, Page, ProblemDetail),
│   │                    artisans.ts (requête E6 : sert aux deux features)
│   └── ui/              StatusBadge, ErrorMessage, Loading, EmptyState, Field, labels.ts, format.ts
└── features/
    ├── interventions/   api.ts, types.ts, pages/, components/
    └── artisans/        api.ts, types.ts, pages/, components/
```

Règles :

- **Aucune logique métier.** Le front n'embarque ni le tableau des transitions, ni les
  règles de disponibilité, ni de validation au-delà de `required`. Il affiche
  `allowedTransitions`, la liste des artisans disponibles et le `detail` des erreurs,
  tels que l'API les renvoie.
- `shared/api/client.ts` est le seul fichier qui appelle `fetch`. Toute réponse non 2xx
  devient une `ApiError` qui porte le `ProblemDetail` ; une réponse d'erreur non JSON
  donne une `ApiError` au message générique.
- Chaque feature expose ses appels dans `api.ts` (fonctions et clés de requête) et ses
  types dans `types.ts`, calqués sur le contrat. Une feature n'importe pas dans une autre,
  sauf les types.
- Les filtres et la page de la liste vivent dans l'URL (`useSearchParams`), pas dans un
  état local : un lien se partage et un rechargement garde le contexte.
- Après une mutation réussie, les requêtes concernées sont invalidées (pas de mise à
  jour optimiste).
- URL d'API toujours relative (`/api/v1/...`). En dev, proxy Vite de `/api` vers
  `http://localhost:8080` ; en prod, nginx.

## 3. Routes et écrans

| Route | Écran | Appels du contrat |
|---|---|---|
| `/` | redirige vers `/interventions` | — |
| `/interventions` | 1. Liste, filtres statut et artisan, pagination | E1, E6 (liste du filtre) |
| `/interventions/:id` | 2. Détail : informations, actions de statut, planification, historique | E2, E3, E5, E4 |
| `/artisans` | 3. Liste et formulaire de création | E6, E7 |

Trois écrans, pas de route de planification : elle se fait dans la page de détail.

Écran 2 : une action par valeur d'`allowedTransitions`. La valeur `SCHEDULED` s'affiche
comme l'action « Planifier », qui ouvre le formulaire de planification dans la page (une
section sous l'en-tête, pas une modale ni une autre route) ; elle n'appelle jamais E3.
C'est un choix de présentation, pas une règle métier. Dans le formulaire, la liste des
artisans n'est demandée (E5) qu'une fois la date choisie, et de nouveau à chaque
changement de date. En cas de succès, le formulaire se ferme et E2 est invalidée.

Chaque écran gère quatre états : chargement, vide, erreur (`detail` affiché dans un
élément `role="alert"`), nominal. Un statut s'affiche toujours avec son libellé, jamais
par la seule couleur.

## 4. Design

Thème violet et blanc, sobre : un outil de travail, pas une vitrine. Aucune esthétique
de SaaS généré.

Tokens, déclarés une seule fois dans `src/app/theme.css` ; aucune couleur en dur
ailleurs :

| Token | Valeur | Usage |
|---|---|---|
| `--primary` | `#5B2D8B` | action dominante, lien actif, focus |
| `--primary-dark` | `#47236D` | survol et état pressé de l'action dominante |
| `--primary-light` | `#F4EFF9` | survol de ligne, fond de l'entrée de navigation active |
| `--bg` | `#ffffff` | fond de page |
| `--surface` | `#f8f9fa` | en-tête de table, barre de navigation |
| `--text` | `#1a1a2e` | texte courant |
| `--text-secondary` | `#555566` | libellés, texte d'appoint |
| `--muted` | `#9ca3af` | séparateurs de texte, valeurs absentes (jamais pour un texte à lire : contraste insuffisant) |
| `--border` | `#e5e7eb` | filets et bordures |
| `--accent` | `#F28C28` | **uniquement** le badge « À planifier » (en bordure ou pastille, avec texte en `--text`) |
| `--danger` | `#B42318` | ajout 2026-12-09 : filet des alertes et message d'erreur sous un champ (contraste 6,5:1 sur blanc) ; aucun autre usage |

Aucun dégradé. Fonte : Plus Jakarta Sans (400, 500, 600), chargée une fois dans
`index.html`, avec repli `system-ui, sans-serif`.

Règles :

1. **Pas de cartes partout.** La page se structure par la typographie, l'espacement et
   des filets `--border`. Pas de boîte ombrée autour de chaque bloc.
2. Rayon de 8px au plus. Ombres quasi absentes (aucune au repos).
3. **Une seule action dominante par écran** (bouton plein `--primary`) : « Planifier »
   ou la transition principale sur le détail, « Ajouter l'artisan » sur les artisans,
   aucune sur la liste. Les autres actions sont en bouton contour ou en lien.
4. **Pas de boutons multiples sur chaque ligne de table** : la ligne entière mène au
   détail, les actions vivent sur le détail.
5. Une icône seulement si elle porte du sens ; jamais décorative.
6. Le statut ne passe **jamais par la seule couleur** : badge avec libellé texte.
7. Focus visible sur tout élément interactif (`outline: 2px solid var(--primary)`,
   décalé) ; navigation complète au clavier ; contrastes WCAG AA.
8. États chargement, vide et erreur soignés : une phrase utile, à la place du contenu,
   sans illustration ni spinner géant.
9. Table dense et lisible : lignes de 40px environ, en-tête `--surface`, filets
   horizontaux seulement, chiffres tabulaires (`font-variant-numeric: tabular-nums`)
   pour les références et les dates, dates au format français.
10. Navigation : une barre supérieure simple, logo texte « PosePilot » (pas d'image),
    deux entrées : Interventions, Artisans.
11. Formulaires : libellé au-dessus du champ, message d'erreur sous le champ, champs
    natifs (`<input type="date">`, `<select>`).

## 5. Contrat consommé


Le contrat n'est plus dans ce fichier : depuis la spec 002 (2026-12-09), sa copie vit dans
[docs/contrat-api.md](../../docs/contrat-api.md). Les renvois « plan §5 » ou « 4.x » de cette
spec se lisent « contrat §x ».

## 6. Tests

| Niveau | Cible |
|---|---|
| `shared/api/client.test.ts` | succès, `ProblemDetail`, erreur non JSON |
| Pages (Testing Library, `fetch` simulé, `MemoryRouter`, `QueryClient` neuf par test) | un test au moins par critère, qui vérifie l'URL et le corps envoyés et ce qui s'affiche |

Chaque test cite son critère : `it('AC-06 — un bouton par transition autorisée', ...)`.
Les réponses simulées reprennent les exemples JSON du contrat, sans champ inventé.

## 7. Docker (à écrire par le développeur)

`Dockerfile` multi-stage, à la racine :

1. étape `build` : image Node (version exigée par Vite 8), `npm ci`, `npm run build` ;
2. étape `runtime` : image `nginx:alpine`, copie de `dist/` et d'un `nginx.conf` qui
   sert les fichiers statiques, renvoie `index.html` pour toute route inconnue
   (`try_files $uri /index.html`) et proxifie `/api/` vers `http://api:8080`. `EXPOSE 80`.

Le `docker-compose.yml` vit dans `posepilot-api` et construit ce dépôt avec le contexte
`../posepilot-front`. Le nom d'hôte `api` est celui du service compose.

## 8. Décisions et limites assumées

- Pas de bibliothèque de formulaires : deux formulaires de deux ou trois champs.
- Pas de mode sombre.
- Pas de test de bout en bout dans cette spec (piste dans `tasks/todo.md`).
- Pas d'authentification, comme le back.

### Écarts décidés pendant la réalisation (2026-12-09)

- **Token `--danger`** ajouté (§4) : une erreur sans couleur propre se confondait avec le texte.
- **E6 dans `shared/api/artisans.ts`** : la requête sert au filtre de la liste et à l'écran
  artisans ; une feature n'important pas les hooks d'une autre, elle monte dans `shared`.
  Le type `Artisan` suit le même chemin (`shared/api/types.ts`).
- **Mode data de React Router 8** (`createBrowserRouter` / `createMemoryRouter` en test,
  `RouterProvider` importé de `react-router/dom`) : les tests rendent les vraies routes.
- **Formulaire de planification** : une fois ouvert, le bouton « Planifier » disparaît et
  « Confirmer la planification » devient l'action dominante (une seule par écran).
- **ESLint 9** et non 10 : `eslint-plugin-react` (règle `react/no-danger`, exigée par la
  section sécurité) ne déclare pas encore ESLint 10. **TypeScript 6.0** et non 7 :
  `typescript-eslint` 8.75 exige `<6.1`. Le gabarit Vite 8 propose oxlint, remplacé par
  ESLint (attendu par la CI et `AGENTS.md`).
- **Fonte auto-hébergée** (`@fontsource/plus-jakarta-sans`, poids 400/500/600, latin) au
  lieu de Google Fonts : la CSP reste en `'self'` partout.
- **nginx non-root** sur le port 80 (Docker ouvre les ports bas aux processus non-root
  depuis 20.10), pour garder le `3000:80` du compose du back.
