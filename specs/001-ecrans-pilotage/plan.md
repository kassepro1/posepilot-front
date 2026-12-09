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

## 5. Contrat consommé (copie de posepilot-api/specs/001-interventions-api/plan.md)

Copie exacte du bloc `CONTRAT` du back. **Ne jamais modifier ici** : un changement se
fait dans le dépôt du back, puis se recopie. `scripts/check-harness.sh` compare les deux
blocs quand les deux dépôts sont côte à côte. La numérotation `4.x` et les renvois E1 à
E7 sont ceux du plan du back.

<!-- CONTRAT:DEBUT -->
### 4.1 Généralités

- Préfixe : `/api/v1`. JSON UTF-8. Pas d'authentification dans cette spec.
- Identifiants : entiers (`number`).
- Dates : `scheduledDate` au format `YYYY-MM-DD` ; `createdAt` et `at` en ISO-8601 UTC
  (suffixe `Z`, précision non contractuelle).
- Un champ sans valeur est présent et vaut `null` (jamais omis).
- Enums (valeurs exactes, en majuscules) :
  - `Trade` : `CUISINE`, `SALLE_DE_BAIN`, `MENUISERIE`, `REVETEMENT_SOL`
  - `InterventionStatus` : `TO_SCHEDULE`, `SCHEDULED`, `IN_PROGRESS`, `DONE`, `CANCELLED`
- Transitions autorisées (ordre contractuel du champ `allowedTransitions`) :

| Depuis | Vers |
|---|---|
| `TO_SCHEDULE` | `SCHEDULED`, `CANCELLED` |
| `SCHEDULED` | `IN_PROGRESS`, `TO_SCHEDULE`, `CANCELLED` |
| `IN_PROGRESS` | `DONE`, `CANCELLED` |
| `DONE` | aucune |
| `CANCELLED` | aucune |

- Le passage vers `SCHEDULED` se fait uniquement par `POST .../schedule`.
- `SCHEDULED → TO_SCHEDULE` (déplanification) remet `scheduledDate` et `artisan` à `null`.
- Un artisan est « occupé » un jour donné s'il a une intervention `SCHEDULED` ou
  `IN_PROGRESS` à cette `scheduledDate`.

### 4.2 Objets

`Artisan`
```json
{ "id": 1, "name": "Atelier Martin", "trade": "CUISINE", "phone": "0612345678", "active": true }
```

`InterventionSummary`
```json
{
  "id": 3,
  "reference": "INT-2026-0003",
  "customerName": "Mme Durand",
  "address": "12 rue des Lilas, 69003 Lyon",
  "trade": "CUISINE",
  "status": "SCHEDULED",
  "scheduledDate": "2026-12-15",
  "artisan": { "id": 1, "name": "Atelier Martin" },
  "createdAt": "2026-12-01T09:30:00Z"
}
```

`InterventionDetail` : tous les champs d'`InterventionSummary`, plus :
```json
{
  "allowedTransitions": ["IN_PROGRESS", "TO_SCHEDULE", "CANCELLED"],
  "history": [
    { "from": "TO_SCHEDULE", "to": "SCHEDULED", "at": "2026-12-02T14:05:00Z" }
  ]
}
```
`history` est trié par `at` croissant ; il est vide (`[]`) tant qu'aucun changement de
statut n'a eu lieu. Pour une intervention non planifiée, `scheduledDate` et `artisan`
valent `null`.

`Page<T>`
```json
{ "content": [], "page": 0, "size": 20, "totalElements": 12, "totalPages": 1 }
```

### 4.3 Endpoints

| # | Méthode et chemin | Succès |
|---|---|---|
| E1 | `GET /api/v1/interventions` | `200` `Page<InterventionSummary>` |
| E2 | `GET /api/v1/interventions/{id}` | `200` `InterventionDetail` |
| E3 | `POST /api/v1/interventions/{id}/transitions` | `200` `InterventionDetail` |
| E4 | `POST /api/v1/interventions/{id}/schedule` | `200` `InterventionDetail` |
| E5 | `GET /api/v1/interventions/{id}/available-artisans` | `200` `Artisan[]` |
| E6 | `GET /api/v1/artisans` | `200` `Artisan[]` |
| E7 | `POST /api/v1/artisans` | `201` `Artisan` + en-tête `Location: /api/v1/artisans/{id}` |

**E1 — liste des interventions.** Paramètres de requête, tous optionnels :

| Paramètre | Type | Défaut | Règle |
|---|---|---|---|
| `status` | `InterventionStatus` | aucun | filtre exact |
| `artisanId` | entier | aucun | filtre exact |
| `page` | entier ≥ 0 | `0` | sinon `400 VALIDATION_ERROR` |
| `size` | entier de 1 à 100 | `20` | sinon `400 VALIDATION_ERROR` |

Les filtres se combinent (ET). Tri fixe : `createdAt` décroissant, puis `id` décroissant.
Une page au-delà de la dernière renvoie `content: []` (pas d'erreur).

**E2 — détail.** `404 NOT_FOUND` si l'identifiant est inconnu.

**E3 — changer de statut.** Corps :
```json
{ "to": "IN_PROGRESS" }
```
Erreurs : `400 VALIDATION_ERROR` (`to` absent), `400 USE_SCHEDULE_ENDPOINT`
(`to` vaut `SCHEDULED`), `404 NOT_FOUND`, `409 TRANSITION_NOT_ALLOWED`.

**E4 — planifier.** Corps (les deux champs sont obligatoires) :
```json
{ "scheduledDate": "2026-12-15", "artisanId": 1 }
```
Vérifications, **dans cet ordre** (la première qui échoue donne la réponse) :

1. corps invalide ou champ absent → `400 VALIDATION_ERROR`
2. intervention inconnue → `404 NOT_FOUND`
3. statut courant qui n'autorise pas `SCHEDULED` → `409 TRANSITION_NOT_ALLOWED`
4. `scheduledDate` avant aujourd'hui (Europe/Paris ; aujourd'hui est accepté) → `400 DATE_IN_PAST`
5. artisan inconnu → `404 NOT_FOUND`
6. artisan inactif → `409 ARTISAN_INACTIVE`
7. métier de l'artisan différent de celui de l'intervention → `409 ARTISAN_TRADE_MISMATCH`
8. artisan occupé ce jour-là → `409 ARTISAN_UNAVAILABLE`

En cas d'erreur, rien n'est modifié.

**E5 — artisans disponibles.** Paramètre obligatoire `date=YYYY-MM-DD`. Renvoie les
artisans actifs, du métier de l'intervention, non occupés à cette date, triés par `name`
croissant (liste vide possible). Erreurs : `400 VALIDATION_ERROR` (date absente ou mal
formée), `400 DATE_IN_PAST`, `404 NOT_FOUND`.

**E6 — liste des artisans.** Paramètres optionnels `trade` (`Trade`) et `active`
(`true`/`false`). Tri par `name` croissant. Pas de pagination.

**E7 — créer un artisan.** Corps :
```json
{ "name": "Atelier Martin", "trade": "CUISINE", "phone": "0612345678" }
```
Règles : `name` non vide, 100 caractères au plus ; `trade` obligatoire ; `phone`
conforme à `^0[1-9][0-9]{8}$`. L'artisan créé est actif. Erreur : `400 VALIDATION_ERROR`.

### 4.4 Erreurs (RFC 9457)

Toute réponse d'erreur a le type de contenu `application/problem+json` et ce corps :
```json
{
  "type": "about:blank",
  "title": "Conflict",
  "status": 409,
  "detail": "L'artisan Atelier Martin a déjà une intervention planifiée le 2026-12-15.",
  "instance": "/api/v1/interventions/3/schedule",
  "code": "ARTISAN_UNAVAILABLE"
}
```
`detail` est une phrase en français, affichable telle quelle. `code` est stable et
contractuel ; le texte de `detail` ne l'est pas. Pour `VALIDATION_ERROR` seulement, un
champ `errors` s'ajoute :
```json
{
  "type": "about:blank",
  "title": "Bad Request",
  "status": 400,
  "detail": "La requête est invalide.",
  "instance": "/api/v1/artisans",
  "code": "VALIDATION_ERROR",
  "errors": [ { "field": "phone", "message": "Le téléphone doit comporter 10 chiffres." } ]
}
```
`errors` peut être vide quand l'erreur ne vise aucun champ précis (JSON illisible).

| `code` | Statut | Cas |
|---|---|---|
| `VALIDATION_ERROR` | 400 | champ invalide ou absent, paramètre mal typé, valeur d'enum inconnue, JSON illisible |
| `DATE_IN_PAST` | 400 | date antérieure à aujourd'hui |
| `USE_SCHEDULE_ENDPOINT` | 400 | `to: "SCHEDULED"` envoyé à E3 |
| `NOT_FOUND` | 404 | intervention ou artisan inconnu, route inconnue |
| `TRANSITION_NOT_ALLOWED` | 409 | transition absente du tableau des transitions |
| `ARTISAN_INACTIVE` | 409 | artisan inactif |
| `ARTISAN_TRADE_MISMATCH` | 409 | métier différent |
| `ARTISAN_UNAVAILABLE` | 409 | artisan occupé ce jour-là |
| `INTERNAL_ERROR` | 500 | toute erreur non prévue (aucun détail technique dans `detail`) |
<!-- CONTRAT:FIN -->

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
