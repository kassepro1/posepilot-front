# AGENTS.md — posepilot-front

Règles du dépôt pour tout agent de code (GitHub Copilot, OpenCode, Claude Code ou autre)
et pour tout humain. Ce fichier est la seule source des règles ; les fichiers de
configuration d'outil ne font que les faire exécuter. Les consignes explicites de
l'humain dans la conversation priment.

## 1. Identité

PosePilot (nom fictif) : outil des collaborateurs en magasin pour piloter les prestations
de pose réalisées par des artisans partenaires. Ce dépôt est le front React. L'API est un
dépôt voisin, `../posepilot-api`, qui porte toutes les règles métier. Langue de travail :
français (code et identifiants en anglais, interface en français).

## 2. Commandes

| But | Commande |
|---|---|
| Installer | `npm ci` |
| Lancer en dev (proxy `/api` vers `localhost:8080`) | `npm run dev` |
| Tout vérifier | `npm run lint && npm run typecheck && npm test && npm run build` |
| Un test | `npx vitest run chemin/du/fichier.test.tsx` |
| Tout lancer (base, API, front) | `docker compose up --build` depuis `../posepilot-api` → `http://localhost:3000` |
| Harnais | `bash scripts/check-harness.sh` |

## 3. Architecture et conventions

React 19, Vite 8, TypeScript strict, React Router 8, TanStack Query 5, Material UI 9
(`@mui/material`, Emotion). Détail dans le plan de la spec en cours.

- Organisation par feature : `src/app` (router, providers, layout, thème),
  `src/shared/{api,ui}`, `src/features/{interventions,artisans}/{api.ts,types.ts,pages,components}`.
- **Aucune logique métier dans le front.** Il affiche les `allowedTransitions`, les
  artisans disponibles et le `detail` des erreurs renvoyés par l'API. Un `if` qui décide
  de ce qui est permis appartient au back. La validation locale des formulaires n'est que de
  l'ergonomie (§4 quater).
- `src/shared/api/client.ts` est le seul fichier qui appelle `fetch` ; toute erreur
  devient une `ApiError` qui porte le `ProblemDetail`.
- Une feature n'importe pas dans une autre (sauf des types). Ce qui sert deux fois monte
  dans `shared` ; pas avant (DRY sans abstraction prématurée).
- **Material UI est la seule bibliothèque de composants** ([spec 003](specs/003-material-ui/spec.md)) :
  pas de seconde bibliothèque d'interface, pas de fichier `.css` applicatif (styles par `sx`
  et le thème). Listes déroulantes en `TextField select` natif (`<select>`). Pas de `any`,
  pas de dépendance ajoutée pour ce que la plateforme fait déjà (`<input type="date">`,
  `URLSearchParams`).
- Tests : Vitest et Testing Library, `fetch` simulé (pas de MSW).

**Contrat API** : la référence est `../posepilot-api/docs/contrat-api.md`. Sa copie
identique (fichier entier) est [docs/contrat-api.md](docs/contrat-api.md). Elle ne se modifie
jamais ici : elle se recopie depuis le back. Types et réponses simulées se calquent sur elle,
sans champ inventé. Les numéros `AC-xx` continuent d'une spec à l'autre : un numéro n'existe
qu'une fois dans le dépôt.

## 3 bis. Conventions de code

Chaque règle dit ce qui la vérifie. `AC-xx` : [spec 002](specs/002-rendez-vous-concurrence/spec.md).

| Règle | Vérifiée par |
|---|---|
| **Le code est en anglais** : identifiants, valeurs d'enum, noms de fichiers. Seule l'interface affichée est en français. `Trade` vaut `KITCHEN`, `BATHROOM`, `CARPENTRY`, `FLOORING` | contrôle 5 de [scripts/check-harness.sh](scripts/check-harness.sh) (aucune ancienne valeur dans `src/`, hors `labels.ts`) ; AC-29 |
| **Exception assumée : `artisan`** (langage ubiquitaire, DDD). C'est le terme métier utilisé en magasin ; il est conservé tel quel (`Artisan`, `artisanId`, `/artisans`, `features/artisans`, `ARTISAN_UNAVAILABLE`), sans renommage en « installer » ni « tradesperson ». Aucun autre terme français n'est admis dans le code | revue ; le contrôle 5 du harnais ne vise que les quatre anciennes valeurs de `Trade`, pas `artisan` |
| **Une seule table de traduction** : tout libellé français d'une valeur du contrat (métier, statut, action, créneau) vient de [src/shared/ui/labels.ts](src/shared/ui/labels.ts), en `Record<Enum, string>` | `tsc` (une valeur sans libellé ne compile pas) ; AC-29 |
| **Nommage** : un champ ou une variable porte le nom de son type ou de ce qu'il contient (`artisan`, `intervention`, `hold`), sauf raison explicite | revue |

## 4. Règles d'interface

Thème violet et blanc, sobre : un outil de travail. Détail dans le [plan 003](specs/003-material-ui/plan.md) (§2).

- Couleurs : uniquement dans [src/app/theme.ts](src/app/theme.ts) (`createTheme`) ; les
  composants les désignent par le thème (`primary.main`, `text.secondary`, `divider`). Aucune
  couleur en dur ailleurs (test AC-32), aucun dégradé. L'orange ne sert qu'au badge « À planifier ».
- Pas de cartes partout : structurer par la typographie, l'espacement et des filets.
- Rayon de 8px au plus ; ombres quasi absentes.
- Une seule action dominante par écran ; pas de boutons multiples sur une ligne de table.
- Une icône seulement si elle porte du sens.
- Le statut ne passe jamais par la seule couleur : badge avec libellé texte.
- Focus visible, navigation au clavier, libellé associé à chaque champ, contrastes WCAG AA.
- États chargement, vide et erreur traités sur chaque écran.
- Table dense et lisible, chiffres tabulaires. Barre supérieure simple, logo texte « PosePilot ».
- Ne pas introduire un nouveau motif d'interface quand un équivalent existe déjà.

## 4 bis. Sécurité d'abord (non négociable)

Chaque règle dit qui la vérifie. Une règle sans vérification ne compte pas.

| Règle | Vérifiée par |
|---|---|
| Aucun `dangerouslySetInnerHTML`, aucun `eval`, `new Function` ni chaîne passée à `setTimeout` | ESLint (`react/no-danger`, `no-eval`, `no-new-func`, `@typescript-eslint/no-implied-eval`) |
| Toute donnée de l'API s'affiche comme du texte (JSX échappe) | test « Sécurité — un nom de client contenant du HTML… » (liste des interventions) |
| Les paramètres d'URL (filtres, recherche, dates, page) passent par une liste blanche (enums du contrat, entiers, dates réelles, texte borné) avant tout usage | `listParams.ts` et ses tests (AC-02, AC-23, AC-24) |
| Aucun secret ni jeton dans le code, le bundle, `localStorage` ou `sessionStorage` | ESLint (`no-restricted-properties` sur les deux stockages), gitleaks en CI |
| Seules des variables `VITE_*` peuvent être lues côté client, et elles sont **publiques** (recopiées dans le bundle) : jamais de secret dedans. Aucune n'est utilisée aujourd'hui | revue ; Vite n'expose rien d'autre |
| Un message d'erreur affiché vient de `ProblemDetail.detail` ou d'un message générique, jamais d'une trace | `ErrorMessage` et `client.test.ts` (AC-13) |
| nginx : CSP stricte tout en `'self'` (fonte auto-hébergée via `@fontsource`), `nosniff`, `Referrer-Policy`, `X-Frame-Options DENY` + `frame-ancestors 'none'`, `Permissions-Policy`, `server_tokens off`, processus non-root | [nginx.conf](nginx.conf), [Dockerfile](Dockerfile) (`USER nginx`), contrôle `curl -I` noté dans le suivi |
| Styles d'Emotion (MUI) : `style-src 'self' 'nonce-$request_id'`, nonce tiré par nginx à chaque requête et écrit par `sub_filter` dans `<meta property="csp-nonce">`, lu par le cache Emotion. **Jamais** de mot-clé `unsafe-*` | `csp.test.ts` (AC-31), `emotionCache.test.tsx` (AC-30), contrôle `curl` dans le [suivi 003](specs/003-material-ui/tracking.md) |
| Aucune dépendance avec une faille connue de gravité haute | `npm audit --audit-level=high` en CI |

## 4 ter. Réservations et concurrence

Vocabulaire et réponses HTTP : [contrat §5](docs/contrat-api.md). Les règles sont appliquées
par le back ; voici ce que le front doit faire pour ne pas les contrarier. Chaque règle dit
ce qui la vérifie ; les `AC-xx` sont ceux de la [spec 002](specs/002-rendez-vous-concurrence/spec.md).

| Règle | Vérifiée par |
|---|---|
| **Pas d'over-booking** : le front ne calcule jamais une disponibilité. Il propose les artisans de `available-artisans` pour la date **et** le créneau choisis, et affiche le refus de l'API | AC-16, AC-21 |
| **Verrouillage optimiste** : toute transition et toute planification envoient la `version` du détail affiché. `409 STALE_VERSION` → « L'intervention a été modifiée entre-temps » + bouton « Recharger » ; jamais de réessai automatique | AC-17, AC-18 |
| **Contrainte en base** : un `409` peut arriver même quand l'écran croyait le créneau libre ; il s'affiche, saisie conservée | AC-21 |
| **Hold** : posé quand artisan, date et créneau sont tous choisis ; un seul par formulaire | AC-19 |
| **TTL** : la durée vient de `expiresAt`, jamais d'une constante du front ; pas de compte à rebours ni de renouvellement | AC-19 |
| **Politique de déblocage** : le front libère (`DELETE`) à chaque changement de choix, à la fermeture du formulaire et en quittant la page ; sinon le hold expire seul. Un hold expiré n'empêche pas d'envoyer la planification | AC-20, AC-21 |
| **Debounce — double soumission** : bouton désactivé pendant la requête **et** aucune requête si une mutation est déjà en cours | AC-22 |
| **Debounce — saisie** : la recherche `q` et la pose d'un hold attendent 300 ms de calme (`shared/ui/useDebouncedValue`) ; les appels de hold sont sérialisés, le dernier choix gagne | AC-20, AC-23 |

## 4 quater. Validations : le back est l'autorité, le front valide pour l'ergonomie

- **Le front ne remplace jamais la règle serveur.** Sa validation évite un aller-retour et
  place le message au bon endroit ; elle ne décide de rien. Une saisie valide ici peut être
  refusée par l'API, et ce refus s'affiche.
- Ce que le front valide : formats seulement (requis, longueurs, format du téléphone,
  `dateFrom ≤ dateTo`, date pas dans le passé ni à plus d'un an), recopiés du contrat §3.
  Jamais une règle d'état (disponibilité, transition, version).
- Divergence entre le front et l'API : l'API a raison, on corrige le front.

| Règle | Vérifiée par |
|---|---|
| Message local **sous le champ** (`TextField` `error` + `helperText`, donc `aria-invalid` et `aria-describedby`) ; aucune requête tant que le formulaire est invalide | AC-25, AC-26, AC-27, AC-33 |
| Les erreurs du serveur (`errors[]`, `DATE_IN_PAST`, `DATE_TOO_FAR`) s'affichent aussi sous le champ | AC-28 |
| Les règles locales sont des fonctions pures dans le `validation.ts` de la feature | `validation.test.ts` (AC-26, AC-27) |
| Les paramètres d'URL (`q`, `dateFrom`, `dateTo` compris) passent par la liste blanche | `listParams.test.ts` (AC-23, AC-24) |

## 5. Workflow spec-driven (obligatoire)

Déroulé détaillé : [.claude/skills/spec-to-feature/SKILL.md](.claude/skills/spec-to-feature/SKILL.md)
(un simple fichier markdown : tout agent peut le lire, même sans mécanisme de skills).

1. **Pas de code sans spec validée par l'humain.** Une spec est un dossier
   `specs/NNN-nom/` avec `spec.md` (besoin, critères `AC-xx` en Given/When/Then),
   `plan.md`, `tasks.md` et `tracking.md`.
2. Tâche non triviale : annoncer le plan avant d'agir. Si ça dérape, s'arrêter et replanifier.
3. **Chaque `AC-xx` est cité par au moins un test** (dans le nom du `it(...)`). Le test
   s'écrit avant le code et se voit rouge avant de passer au vert.
4. **Le suivi se met à jour à chaque étape, avec preuve** : étape cochée et datée, état
   courant, prochaine action, commande de vérification, lignes de verdict de la sortie.
   « Code écrit » n'est pas « vérifié ».
5. **Un contrat se lit, il ne se devine pas** : doc de la version exacte d'une
   bibliothèque, schéma d'un outil, contrat API. Noter la source.
6. **Le harnais avant l'avancement** : une erreur trouvée se corrige et se protège par un
   test ou une garde avant de passer à la suite.

Spec en cours : [spec 003](specs/003-material-ui/spec.md) ·
[plan](specs/003-material-ui/plan.md) ·
[tâches](specs/003-material-ui/tasks.md) ·
[suivi](specs/003-material-ui/tracking.md). Specs livrées :
[001](specs/001-ecrans-pilotage/spec.md) ([plan](specs/001-ecrans-pilotage/plan.md) : architecture),
[002](specs/002-rendez-vous-concurrence/spec.md) ([suivi](specs/002-rendez-vous-concurrence/tracking.md)).
Vue d'ensemble : [tasks/todo.md](tasks/todo.md).

## 6. Définition du « fini »

- Tous les AC de la spec sont cités par un test vert.
- Lint, `typecheck`, tests et build verts ; `bash scripts/check-harness.sh` vert ; sorties dans le suivi.
- Écran constaté dans un navigateur contre le vrai back (capture dans le suivi), règles
  d'interface relues.
- `tasks.md`, `tracking.md` et `tasks/todo.md` à jour. Rien de non vérifié présenté comme fait.

## 7. Garde-fous

Interdits, quel que soit l'outil :

- lire ou écrire `.env`, `.env.*` (sauf `.env.example`) ou tout secret ; ne jamais
  écrire de secret dans le code, un test, un log ou un commit ;
- modifier `docs/contrat-api.md` autrement que par recopie depuis le back ;
- `git push --force`, réécrire l'historique partagé, pousser sur `main` sans revue ;
- commande destructive : `rm -rf`, `git reset --hard`, `git clean` ;
- désactiver, contourner ou affaiblir un test, une règle de lint, une garde ou la CI
  pour « passer au vert » ;
- commiter ou pousser sans demande de l'humain.

**Une garde que la machine n'exécute pas n'est pas une garde.** Qui exécute quoi :

| Garde | Exécutée par |
|---|---|
| Specs complètes, AC cités par un test et définis une seule fois, liens de ce fichier, `docs/contrat-api.md` identique à celui du back et sans seconde copie dans un plan, valeurs de `Trade` en anglais | [scripts/check-harness.sh](scripts/check-harness.sh), en CI ([ci.yml](.github/workflows/ci.yml)) : vaut pour tous les outils |
| Secrets dans l'historique | gitleaks, en CI |
| Écriture ou lecture par le shell de `.env*` | [scripts/guard-protected-files.sh](scripts/guard-protected-files.sh), appelé avant chaque écriture ou commande shell par le hook de [.claude/settings.json](.claude/settings.json) |
| Lecture de secrets, commandes destructives | règles `deny` de [.claude/settings.json](.claude/settings.json) et de [opencode.json](opencode.json) |

Un outil sans hook local (Copilot, par exemple) reste tenu par ces règles et rattrapé
par la CI. Ajouter un outil au projet, c'est brancher `guard-protected-files.sh` sur son
mécanisme d'avant-exécution s'il en a un (le script lit sur son entrée standard un JSON
`{tool_name, tool_input}` et sort en code 2 pour bloquer).

Ce dépôt n'a pas de serveur MCP : l'accès en lecture à la base se fait depuis `posepilot-api`.

## 8. Boucle d'apprentissage

- Début de session : lire [tasks/lessons.md](tasks/lessons.md) et le suivi de la spec en cours.
- Après une correction de l'humain ou un piège qui a coûté un cycle : ajouter une leçon
  (contexte, règle, comment la vérifier) avant de continuer.
- Une leçon qui revient devient une garde exécutée (test ou contrôle dans `check-harness.sh`).
