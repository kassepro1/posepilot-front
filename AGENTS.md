# AGENTS.md — posepilot-front

Règles du dépôt pour tout agent de code (GitHub Copilot, OpenCode, Claude Code ou autre)
et pour tout humain. Ce fichier est la seule source des règles ; les fichiers de
configuration d'outil ne font que les faire exécuter. Les consignes explicites de
l'humain dans la conversation priment.

## 1. Identité

PosePilot (nom fictif) : outil des collaborateurs en magasin pour piloter les prestations
de pose réalisées par des artisans partenaires ; à partir de la spec 004, quatre publics
(administrateur, magasin, intervenant, client). Ce dépôt est le front React. L'API est un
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
| Dev avec connexion (spec 004) | `docker compose up -d postgres keycloak kafka` depuis `../posepilot-api`, API lancée, puis `npm run dev` (`http://localhost:5173`) ; Keycloak sur `http://localhost:8081` ; réglages publics `VITE_OIDC_AUTHORITY`, `VITE_OIDC_CLIENT_ID` (`.env.example`) |
| Harnais | `bash scripts/check-harness.sh` |
| E2E (spec 004) | pile : `docker compose -p posepilot-e2e --env-file .env.example up -d --build --wait` depuis `../posepilot-api` ; puis ici `set -a; . ../posepilot-api/.env.example; set +a; npm run e2e` ; arrêt : `down -v` sur le même projet. **Rejouer = pile neuve** (spec 006) : E2E 11 lie le compte `nouveau` par un code à usage unique, et un compte lié ne se relie pas ; avant de rejouer, `down -v` puis `up` (le job CI part toujours d'une pile neuve) |

## 3. Architecture et conventions

React 19, Vite 8, TypeScript strict, React Router 8, TanStack Query 5, Material UI 9
(`@mui/material`, Emotion). Détail dans le plan de la spec en cours.

- Organisation par feature : `src/app` (router, providers, layout, thème),
  `src/shared/{api,ui}`, `src/features/{interventions,artisans,customers,quotes,availability,notifications,dashboard,planning}/{api.ts,types.ts,pages,components}`.
  Quand un écran a besoin d'un morceau d'une autre feature (formulaire client dans « Nouvelle
  intervention », interventions d'un client sur sa fiche), c'est `src/app/routes.tsx` qui les assemble
  (prop de rendu) : pas d'import entre features (spec 005).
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
| Aucun accès à `localStorage` / `sessionStorage`, ni direct, ni par `window.`, ni passé en valeur | ESLint (`no-restricted-properties`, `no-restricted-globals`) ; exception unique d'une ligne dans `src/shared/auth/oidc.ts` |
| Toute donnée de l'API s'affiche comme du texte (JSX échappe) | test « Sécurité — un nom de client contenant du HTML… » (liste des interventions) |
| Les paramètres d'URL (filtres, recherche, dates, page) passent par une liste blanche (enums du contrat, entiers, dates réelles, texte borné) avant tout usage | `listParams.ts` et ses tests (AC-02, AC-23, AC-24 ; clients AC-43 ; `customerId` AC-47) |
| Aucun secret ni jeton dans le code, le bundle, `localStorage` ou `sessionStorage` (à partir de la spec 004 : jetons en mémoire ; §4 quinquies pour la seule exception, l'état transitoire du flux OIDC) | ESLint (`no-restricted-properties` sur les deux stockages), gitleaks en CI |
| Seules des variables `VITE_*` peuvent être lues côté client, et elles sont **publiques** (recopiées dans le bundle) : jamais de secret dedans. Seules `VITE_OIDC_AUTHORITY` et `VITE_OIDC_CLIENT_ID` existent (spec 004, `.env.example`) | revue ; Vite n'expose rien d'autre ; AC-35 (aucun `client_secret` dans `src/`) |
| Un message d'erreur affiché vient de `ProblemDetail.detail` ou d'un message générique, jamais d'une trace ; une erreur de rendu tombe sur l'`errorElement` de la route racine (`RootErrorPage`), jamais sur l'écran par défaut du routeur qui montre la pile | `ErrorMessage` et `client.test.ts` (AC-13) ; `rootError.test.tsx` (AC-13 : un écran qui lève → message générique, aucune trace) |
| nginx : CSP stricte tout en `'self'` (fonte auto-hébergée via `@fontsource`), `nosniff`, `Referrer-Policy`, `X-Frame-Options DENY` + `frame-ancestors 'none'`, `Permissions-Policy`, `server_tokens off`, processus non-root. [nginx.conf](nginx.conf) est un **modèle** : [scripts/nginx-conf.mjs](scripts/nginx-conf.mjs) y écrit, à la construction de l'image, l'origine de `VITE_OIDC_AUTHORITY` (`connect-src`) ; non rendu, nginx refuse de démarrer | [nginx.conf](nginx.conf), [Dockerfile](Dockerfile) (`USER nginx`), `scripts/nginx-conf.test.ts` (AC-41), contrôle `curl -I` noté dans le suivi |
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
| **Politique de déblocage** : le front libère (`DELETE` en `keepalive`) à chaque changement de choix, à la fermeture du formulaire, en quittant la page et à la fermeture de l'onglet (`pagehide`, écouteur retiré au démontage) ; sinon le hold expire seul. Un hold expiré n'empêche pas d'envoyer la planification | AC-20 (dont `pagehide`), AC-21 |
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

## 4 quinquies. Connexion, rôles, droits (à partir de la spec 004)

Vocabulaire et matrice : [contrat §6](docs/contrat-api.md). Les `AC-xx` sont ceux de la
[spec 004](specs/004-securite-roles/spec.md).

| Règle | Vérifiée par |
|---|---|
| **Le front ne décide jamais d'un rôle ni d'un droit.** Il affiche selon ce que l'API renvoie : `Me.roles` (E10) pour le menu, `allowedTransitions`, `allowedActions`, `schedulable` pour les actions. Aucun `if (role === …)` dans un composant d'action ; le jeton n'est jamais décodé pour décider | AC-38, AC-39 ; spec 005 : AC-48 (navigation), AC-47 (lien vers la fiche client et bouton « Nouvelle intervention » selon la même table que le menu, jamais selon un rôle), AC-46 (espace client sans action : `allowedTransitions: []`) ; spec 006 (AC-56), spec 007 (AC-62) |
| **Masquer n'est pas protéger** : une URL saisie à la main charge l'écran et affiche le refus de l'API (`403`, `404`) | AC-37, AC-38 |
| **Client public : aucun secret de client** dans le code, le bundle ou une variable `VITE_*` ; flux Authorization Code + PKCE seulement | AC-35 (test de source), gitleaks |
| **Le mot de passe ne passe jamais par l'application** : il se saisit sur la page de Keycloak | AC-34 |
| **Jetons en mémoire seulement.** Seule exception aux stockages du navigateur : l'état transitoire du flux (`state`, `code_verifier`, sans jeton) en `sessionStorage`, écrit par la bibliothèque, dans le seul fichier `src/shared/auth/oidc.ts` | AC-35 (`oidc.test.ts`), ESLint partout ailleurs |
| **`src/shared/auth/` est le seul endroit qui connaît la bibliothèque OIDC** ; `client.ts` reste le seul à appeler `fetch` et joint le jeton | AC-35 |
| **`401` : on ferme, on le dit, on ne rejoue pas** ; pas de boucle de redirection | AC-36 |
| **CSP** : `connect-src 'self'` + l'origine exacte de Keycloak, rien d'autre, générée depuis `VITE_OIDC_AUTHORITY` (la valeur du bundle) par son origine ; une autorité qui n'est pas une origine `http(s)` simple fait échouer la construction ; pas d'iframe (`frame-src` absent) ; toujours aucun `unsafe-*` | AC-41 (`csp.test.ts`, `scripts/nginx-conf.test.ts`), contrôle navigateur dans le suivi |
| **Un `returnTo` passe par la liste blanche** (chemin interne) : aucun caractère de contrôle, résolu sur l'origine et exigé de même origine, `/login` et `/auth` refusés sur le chemin résolu ; pas de redirection ouverte. Le retour de Keycloak **remplace** `/auth/callback?code=…` dans l'historique | AC-34 |

## 4 sexies. Montants, disponibilités, notifications, indicateurs (specs 007 à 010)

| Règle | Vérifiée par |
|---|---|
| **Aucun montant n'est calculé ici** : ni total, ni TVA, ni sous-total de ligne. L'écran affiche ceux de la réponse ; seule la conversion euros ↔ centimes de la saisie et de l'affichage est permise (`formatCents` dans `format.ts`, `parseEuros` et `centsToInput` dans `features/quotes/validation.ts`), par manipulation de chaîne, jamais par flottant | spec 007, AC-58 (dont le test de source), AC-57 ; E2E 13 |
| **Aucune disponibilité n'est calculée ici** : la grille montre `weekly` tel que reçu, les artisans proposés viennent de E5 ; un conflit s'affiche avec ses rendez-vous, il ne se contourne pas (pas de « forcer », D21) | spec 008, AC-65, AC-67, AC-70 ; E2E 15, E2E 16 |
| **Kafka est invisible du front** : il ne connaît que E36 à E38 ; un type de notification inconnu s'affiche quand même ; aucun code ne lit `type` | spec 009, AC-74 (dont le test de source) ; E2E 18 |
| **Pas de temps réel** : E37 est interrogé toutes les 30 s, onglet visible seulement ; un refus (`4xx`, `429`) arrête l'interrogation (pas de relance), une erreur n'affiche rien ; le nombre est dans le nom du lien, sans région `aria-live` | spec 009, AC-71 (horloge simulée) ; E2E 18 |
| **Aucun indicateur n'est calculé ici** : le tableau de bord et le planning affichent `Dashboard` et `Planning` tels que reçus (ni total, ni taux, ni tri) ; l'état d'une demi-journée est `state` ; seule la longueur de la barre de charge divise les deux nombres reçus, jamais écrite en texte | spec 010, AC-75 (dont le test de source), AC-76, AC-78 ; E2E 20 |

## 4 septies. OWASP Top 10 (2021) et risques du client

Ce que le front peut tenir lui-même ; le reste est à l'API (cloisonnement, IDOR, contenu des journaux).
**Chaque mesure est prouvée par un contrôle automatique** (test Vitest, ESLint, script de build, CI) ;
une ligne sans preuve automatique, ou qui dit « non couvert », fait échouer `check-harness.sh` (contrôle 6).
Le comportement dans un vrai navigateur contre la vraie pile (Keycloak, API, nginx) est prouvé par la
suite E2E Playwright [e2e/securite.e2e.ts](e2e/securite.e2e.ts), [e2e/clients.e2e.ts](e2e/clients.e2e.ts) (spec 005), [e2e/onboarding.e2e.ts](e2e/onboarding.e2e.ts) (spec 006), [e2e/devis.e2e.ts](e2e/devis.e2e.ts) (spec 007), [e2e/disponibilites.e2e.ts](e2e/disponibilites.e2e.ts) (spec 008) et [e2e/notifications.e2e.ts](e2e/notifications.e2e.ts) (spec 009) et [e2e/planning.e2e.ts](e2e/planning.e2e.ts) (spec 010) (job CI `e2e`), citée « E2E n » ci-dessous.

| Risque | Règle du front | Prouvé par |
|---|---|---|
| A03 Injection — XSS, paramètres d'URL | Aucun `dangerouslySetInnerHTML` ni `eval` ; toute donnée s'affiche en texte (JSX), fiches clients comprises ; CSP `script-src 'self'`, styles par nonce, jamais `unsafe-*` ; paramètres d'URL en liste blanche avant tout appel, identifiants de route (`:id`) compris (`POSITIVE_ID`, sinon « Page introuvable » sans appel) | ESLint `react/no-danger`, `no-eval`, `no-new-func` (CI) ; test « Sécurité — un nom de client contenant du HTML… » ; AC-48 (nom et adresse de client en HTML, liste et fiche) ; AC-56 (nom d'artisan, référence de pièce et motif de refus en HTML) ; AC-02, AC-43, AC-47 (`listParams.test.ts`) ; AC-02 (`routeIds.test.tsx` : six routes à `:id`, identifiant invalide → aucun appel) ; AC-30, AC-31, AC-41 (`csp.test.ts`, `emotionCache.test.tsx`) ; E2E 9 et E2E 10 (écrans de la spec 005 sans violation CSP) ; E2E 11 et E2E 12 (écrans de la spec 006 sans violation CSP ni erreur console) ; AC-64 (désignation de ligne et nom de client en HTML affichés en texte) ; E2E 13 (écrans de la spec 007 sans violation CSP ni erreur console) ; AC-68 (motif d'absence en HTML affiché en texte) ; E2E 15 à E2E 17 (écrans de la spec 008 sans violation CSP ni erreur console) ; AC-74 (`message` de notification en HTML affiché en texte, aucun élément injecté ; `unreadOnly` en liste blanche : AC-72) ; E2E 18 et E2E 19 (écrans de la spec 009 sans violation CSP) ; spec 010 : AC-78 (nom d'intervenant et détenteur d'un hold en HTML affichés en texte), AC-77 (`weekStart` : vraie date et lundi ; `trade` : enum, en liste blanche), AC-80 (`trade` jamais envoyé par « Mon planning ») ; E2E 20 (tableau de bord et planning sans violation CSP ni erreur console) |
| A07 Authentification — vol de jeton | Jetons en mémoire seulement ; l'état du flux (sans jeton) en `sessionStorage`, un seul fichier ; `401` : session fermée, pas de rejeu ni de boucle | AC-35 (`oidc.test.ts` : stockages vides après connexion), ESLint `no-restricted-properties` / `no-restricted-globals`, AC-36 ; E2E 4 (session révoquée), E2E 8 (aucun jeton en stockage ni en cookie) |
| A02 / A05 — secret dans le bundle | Client public, PKCE, aucun `client_secret` ; `VITE_*` publiques seulement | AC-35 (réglages sans secret, test de source sur `src/`), gitleaks en CI |
| A01 Contrôle d'accès — redirections | `redirect_uri` et `post_logout_redirect_uri` dérivés de l'origine, acceptés par Keycloak seulement s'ils figurent dans les URI enregistrées du client ; `returnTo` interne en liste blanche (pas de redirection ouverte : caractères de contrôle refusés, `/\t/evil.example` compris, même origine exigée après résolution) ; retour de connexion par `replace` (le `code` ne reste pas dans l'historique) ; retour en erreur sans détail | AC-35 (réglages), AC-34 (`safeReturnTo` : caractères de contrôle, `%09` décodé, chemin résolu ; `historyAction` `REPLACE` ; retour en erreur) ; URI enregistrées : test du fichier de realm côté API (AC-46 de l'API) ; essai navigateur contre le vrai Keycloak : E2E 1 (code + PKCE S256) et E2E 5 (retour de déconnexion) |
| A01 Contrôle d'accès — droits, IDOR | Aucune décision de droit : menus selon `Me.roles`, actions selon `allowedTransitions` et `allowedActions` (dossier d'onboarding) ; un écran n'appelle pas un endpoint que le menu n'ouvre pas (pas de `403` attendu en console) ; une URL saisie à la main affiche le refus (`403`, `404`) de l'API | AC-38, AC-39 (test de source : aucun rôle dans `src/features`), AC-37, AC-46 (espace client : `customerId` jamais envoyé, l'API cloisonne ; `404` affiché), AC-47, AC-48 ; spec 006 : AC-56 (boutons du dossier selon `allowedActions` seuls, même pour un ADMIN ; `404` d'une fiche affiché), AC-55 (espace intervenant sans identifiant envoyé), AC-38 (liste générale ouverte par un ARTISAN : E6 non appelé) ; cloisonnement : tests de l'API (contrat §6.4) ; E2E 2 (404 d'une intervention d'un autre), E2E 3 (403), E2E 10 (un client ne voit que ses interventions ; 404 sur celle d'un autre), E2E 12 (404 sur la fiche d'un autre intervenant ; aucun `403` ni appel à E6 pour `martin`) ; spec 007 : AC-60 (boutons du devis selon `allowedActions` seuls, même pour un ADMIN), AC-61 (`404` d'un devis affiché), AC-62 (planification selon `schedulable` seul, aucun composant ne compare le statut du devis ; numéro du devis en lien selon la navigation, pas de `403` pour un intervenant), AC-63 (« Créer un devis » selon la navigation) ; E2E 14 (un client ne reçoit que ses devis hors brouillon ; 404 sur le devis d'un autre client) ; spec 008 : AC-69 (« Mes disponibilités » sur `Me.artisanId`, aucun identifiant choisi par l'écran ; lien de la fiche côté magasin ; `404` affiché sans donnée), AC-67 (liens des rendez-vous en conflit rendus pour tous : l'API cloisonne à l'ouverture) ; E2E 17 (404 sur les disponibilités d'un autre intervenant, aucun `403`) ; spec 009 : AC-71 (lien et E37 selon la table `NOTIFIED`, jamais un rôle dans un composant : un compte sans rôle n'appelle pas E37), AC-72 (aucun identifiant envoyé à E36, l'API ne renvoie que les siennes), AC-73 (cible = affichage, l'API décide de l'accès) ; E2E 19 (lecture de la notification du magasin par durand, requête détournée : `404`, notification restée non lue) ; spec 010 : AC-80 (« Tableau de bord » et « Planning » selon la table de navigation, « Mon planning » sans identifiant ni `trade` envoyé ; E39 jamais appelé par un intervenant), AC-38 ; E2E 21 (martin : sa seule ligne, même avec `trade` forcé dans l'URL ; ni E39 ni `403` en navigation ; `/dashboard` saisi à la main affiche le `403` de l'API) |
| A02 / A04 — secret à usage unique (code d'invitation) | Le code d'invitation s'affiche une seule fois, avec un bouton copier ; il vit dans l'état local de l'écran seulement : ni `localStorage` / `sessionStorage`, ni URL, ni cache TanStack (la mutation ne garde ni réponse ni variables) ; quitter la page le fait disparaître. Même règle pour le code saisi par l'intervenant. Sans presse-papiers (HTTP hors `localhost`), « copie impossible, sélectionnez le code », aucune exception | AC-51 (test « traces » : stockages, URL, cache des requêtes et des mutations, après aller-retour), AC-53 (code saisi absent de tout cache), AC-51 (`navigator.clipboard` absent) ; ESLint `no-restricted-properties` (stockages) ; E2E 11 (code absent de l'URL et des stockages, absent au retour sur la fiche) |
| A05 Configuration — en-têtes, clickjacking | CSP stricte, `frame-ancestors 'none'`, `X-Frame-Options DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `server_tokens off`, nginx non-root ; en-têtes au seul niveau du serveur, donc aussi sur les `429` | AC-41 (`csp.test.ts` : en-têtes, `server_tokens`, `USER nginx`), AC-81 |
| A05 Configuration — limite de déploiement (risque assumé) | La démonstration sert nginx en HTTP sur `localhost` : **TLS est hors de son périmètre** (à terminer devant nginx, avec HSTS et `report-to`, en production). La clé de la limitation de débit est l'adresse du pair TCP (`$binary_remote_addr`) : **derrière un proxy, régler `set_real_ip_from` sur l'adresse du proxy seul** (et `real_ip_header X-Forwarded-For`), sinon toutes les requêtes portent l'adresse du proxy et la limite devient globale (un client épuise le quota de tous). Ne jamais faire confiance à `X-Forwarded-For` sans `set_real_ip_from` restreint | AC-81 (`csp.test.ts`, « limite de déploiement assumée » : aucun `set_real_ip_from` ni `real_ip_header`, clé jamais tirée d'un en-tête, `listen 80` seul ; sabotage `set_real_ip_from 0.0.0.0/0` vu rouge). TLS : justification, non test — la démo n'a ni certificat ni nom de domaine, et un test du front ne peut pas prouver une terminaison TLS faite hors de ce dépôt ; ce qui est testable (aucun secret ni jeton dans une URL journalisée, CSP sans `report-to` en HTTP) l'est déjà (AC-82) |
| A04 Conception — intégrité des montants (spec 007) | Aucun montant calculé dans le front : totaux, TVA et total de ligne affichés tels que reçus ; une ligne modifiée perd son total et les totaux sont marqués « avant modification » ; saisie en euros convertie en centimes par découpage de chaîne (aucun flottant) ; aucun total envoyé à l'API | AC-58 (réponse incohérente exprès affichée telle quelle, corps de E27 et E28 sans total, test de source : aucune opération sur un champ `…Cents`, ni `reduce`, ni arrondi), AC-57 (`formatCents` exact jusqu'à `Number.MAX_SAFE_INTEGER`), `parseEuros` (`0,1` + `0,2`, virgule française) ; E2E 13 (corps de E27 réel sans total, montants affichés = réponse de l'API) |
| A04 Conception — intégrité des indicateurs (spec 010) | Aucun indicateur calculé : nombres, taux et charge affichés tels que reçus, même incohérents ; ordre des lignes = ordre reçu ; état d'une demi-journée = `state` (le front ne croise ni rendez-vous, ni holds, ni disponibilités) ; `acceptanceRate: null` → « — » | AC-75 (réponse incohérente exprès affichée telle quelle ; test de source : aucune opération sur un champ de `Dashboard`, ni `reduce`, ni `Math`, une seule division pour la longueur de la barre), AC-76 (`0 / 0` sans barre), AC-77 (ordre reçu), AC-78 (réponse contradictoire exprès : `state` seul) ; E2E 20 (chiffres de l'écran = réponse réelle de E39, lignes et états = E40) |
| A04 Conception — intégrité du planning (spec 008) | Aucune disponibilité calculée : grille = `weekly` reçu, une absence ne décoche rien ; artisans proposés = réponse de E5 ; la présence d'un rendez-vous n'est jamais testée localement ; `409 UNAVAILABILITY_CONFLICT` affiché avec ses rendez-vous, aucun bouton pour passer outre (D21) ; `409 OUTSIDE_AVAILABILITY` affiché, saisie conservée ; `409 UNAVAILABILITY_LIMIT_REACHED` (50 absences non terminées) : titre de `labels.ts` et `detail`, saisie conservée, rien à forcer | AC-66 (limite d'absences), AC-65 (grille telle que reçue ; sabotage « absence qui décoche » rouge), AC-67 (aucun bouton « forcer », « ignorer »… ; conflit sur la semaine type et sur l'absence), AC-70 ; E2E 15 (martin absent de E5 le jour de son congé, présent la semaine suivante), E2E 16 (409 réel, liens, aucun contournement) |
| A04 Conception — abus, rafales | Limitation de débit de `/api/` par nginx (§6.7) ; `429` affiché, jamais relancé ; aucun `4xx` retenté ; double soumission bloquée (bouton désactivé et garde) sur toute création ; « Annuler l'intervention » (terminal) et « Déplanifier » confirmés dans la page avant E3 ; interrogation périodique (spec 009) bornée : 30 s, arrêtée onglet masqué et après un refus | AC-81 (`csp.test.ts`, `auth.test.tsx`, `queryClient.test.ts`) ; AC-22, AC-44, AC-45, AC-49, AC-52, AC-58, AC-61, AC-65, AC-66, AC-68, AC-73 (double clic : une seule requête) ; AC-71 (horloge simulée : rythme, onglet masqué, `429` / `403` / `404` non relancés) ; AC-07 (confirmation : premier clic sans E3, « Confirmer » une seule fois, « Retour » rien) ; E2E 7 (rafale réelle continue, `429` sondé avant le hold, `detail` affiché, pas de relance) |
| A06 Composants vulnérables | Une dépendance ajoutée par besoin réel ; `package-lock.json` et `npm ci` ; audit à chaque push et chaque semaine (une faille publiée sans commit se voit) | `npm audit --audit-level=high` en CI (job `test`, et job `audit` planifié chaque lundi), garde « A06 » de `csp.test.ts` |
| A08 Intégrité | SRI `sha384` + `crossorigin` sur chaque script et feuille de style de `index.html` ; tout servi depuis `'self'` | `scripts/sri.mjs --check` dans `npm run build` (CI, image Docker), AC-82 ; `scripts/sri.test.ts` (AC-82 : `dist` factice, empreinte altérée, balise sans `integrity` ou sans `crossorigin` → code 1 ; sabotage du contrôle vu rouge) ; E2E 6 (ressources chargées avec `integrity`) |
| A09 Journalisation | Violations CSP envoyées à E41 (`report-uri`) ; `X-Request-Id` transmis à l'API pour corréler ses journaux de sécurité ; aucun jeton ni donnée dans les URL journalisées | AC-82 (`csp.test.ts`) ; contenu des journaux : tests de l'API (contrat §6.8) |
| A10 SSRF | Sans objet côté serveur ; le navigateur ne joint que `'self'` et l'origine de Keycloak | AC-41 (`connect-src`) |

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

7. **Une spec « à faire » est annoncée, pas exigée.** Tant que la ligne de statut de son
   `spec.md` commence par `Statut : **à faire**`, le harnais la signale (ligne `note`, verdict
   « VERT — n spec(s) à faire ») sans exiger ses AC. Dès qu'un test cite un de ses AC ou
   qu'une tâche `T` est cochée, le statut doit passer à « à coder » et **tous** ses AC sont
   exigés : laisser « à faire » sur une spec commencée fait échouer le harnais. Ne jamais
   remettre « à faire » pour repasser au vert.
8. **Les specs se livrent dans l'ordre de leur numéro**, en parallèle de la spec de même
   numéro de l'API ; le contrat est déjà écrit pour les deux.

Dernière spec livrée : [003](specs/003-material-ui/spec.md)
([plan](specs/003-material-ui/plan.md), [suivi](specs/003-material-ui/tracking.md)) ; avant elle
[001](specs/001-ecrans-pilotage/spec.md) ([plan](specs/001-ecrans-pilotage/plan.md) : architecture) et
[002](specs/002-rendez-vous-concurrence/spec.md) ([suivi](specs/002-rendez-vous-concurrence/tracking.md)).
[004](specs/004-securite-roles/spec.md) ([suivi](specs/004-securite-roles/tracking.md)) : codée et
prouvée de bout en bout, statut « livrée » à poser après revue.
[005](specs/005-clients-interventions/spec.md) ([suivi](specs/005-clients-interventions/tracking.md)) : codée et prouvée.
[006](specs/006-intervenants-onboarding/spec.md) ([suivi](specs/006-intervenants-onboarding/tracking.md)) : codée et prouvée.
[007](specs/007-devis/spec.md) ([suivi](specs/007-devis/tracking.md)) : codée et prouvée.
[008](specs/008-disponibilites/spec.md) ([suivi](specs/008-disponibilites/tracking.md)) : codée et prouvée.
[009](specs/009-notifications/spec.md) ([suivi](specs/009-notifications/tracking.md)) : codée et prouvée.
**Spec en cours (à coder)** : [010](specs/010-tableau-de-bord-planning/spec.md) ·
[plan](specs/010-tableau-de-bord-planning/plan.md) · [tâches](specs/010-tableau-de-bord-planning/tasks.md) ·
[suivi](specs/010-tableau-de-bord-planning/tracking.md).
À partir de 004, un même numéro désigne la même fonctionnalité dans les deux dépôts.
Feuille de route et décisions : [tasks/todo.md](tasks/todo.md).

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
| Specs complètes, AC cités par un test et définis une seule fois (specs « à faire » signalées, §5 règle 7), liens de ce fichier, `docs/contrat-api.md` identique à celui du back et sans seconde copie dans un plan, valeurs de `Trade` en anglais | [scripts/check-harness.sh](scripts/check-harness.sh), en CI ([ci.yml](.github/workflows/ci.yml)) : vaut pour tous les outils |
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
