# Spec 004 — Connexion OIDC, rôles et affichage selon le rôle (front)

Statut : **à coder** (2026-12-09) — périmètre et choix arrêtés par Momar le 2026-12-09 (Keycloak,
Authorization Code + PKCE, quatre rôles, droits imposés par l'API) ; ils ne se rediscutent pas.
Plan : [plan.md](plan.md) · Tâches : [tasks.md](tasks.md) · Suivi : [tracking.md](tracking.md) ·
Contrat (version 3, copie) : [docs/contrat-api.md](../../docs/contrat-api.md) §3 (ordre commun), §4, §6

Pendant côté API : `../posepilot-api/specs/004-securite-roles/`.

## Besoin

L'outil sert désormais quatre publics. Chacun se connecte sur la page de Keycloak, revient
sur l'application, et n'y voit que les écrans et les actions qui le concernent. **Le front ne
décide d'aucun droit** : il affiche ce que l'API lui dit (`Me.roles`, `allowedTransitions`),
envoie le jeton, et montre les refus (`401`, `403`, `404`) tels que l'API les exprime.

## Périmètre

Dans la spec : écran de connexion et de déconnexion ; flux Authorization Code + PKCE avec une
bibliothèque OIDC ; jeton d'accès joint à chaque appel ; renouvellement ; `401`, `403` ;
navigation selon `Me.roles` (E10) ; `heldBy` d'un hold ; CSP (`connect-src` vers Keycloak).

Ajouté le 2026-12-09 : limitation de débit de `/api/` par nginx (AC-81) ; rapports de violation CSP,
SRI et corrélation (AC-82) ; règles OWASP du client (AGENTS.md §4 septies).

Hors spec : page de connexion elle-même (celle de Keycloak, non thémée) ; inscription, mot de
passe oublié (Keycloak) ; écrans client, intervenant, devis… (specs 005 à 010).

## Ce qui change dans les specs 001 à 003

Les critères gardent leur numéro. Leurs tests rendent les écrans avec une session simulée
(`renderApp`, plan §7) ; aucune assertion n'est affaiblie.

- AC-13 : `client.ts` joint l'en-tête `Authorization` (AC-35).
- AC-31 : la CSP gagne une origine dans `connect-src` (AC-41) ; toujours aucun `unsafe-*`.
- AC-19 à AC-21 : le message « créneau tenu » vient du `detail` de l'API, qui nomme le détenteur.

## Critères d'acceptation

Numérotation continue après la 003 (AC-30 à AC-33).

**AC-34 — Sans session, l'écran de connexion.**
Given aucune session, When j'ouvre n'importe quelle page (ex. `/interventions/3`), Then je
suis conduit sur `/login`, qui montre « PosePilot », un bouton « Se connecter » et rien
d'autre de l'application ; aucun appel à `/api/` n'est parti. When je clique « Se connecter »,
Then la redirection vers Keycloak est demandée à la bibliothèque (flux `code`, PKCE), avec la
page voulue en mémoire. When Keycloak me ramène sur `/auth/callback` avec un code valide,
Then la session est ouverte et j'arrive sur la page voulue (`/interventions/3`). Given un
retour en erreur (`error=access_denied`, `state` inconnu), Then `/login` affiche « La
connexion a échoué. » sans détail technique.

**AC-35 — Le jeton accompagne chaque appel, et ne se range nulle part.**
Given une session, When n'importe quel appel à l'API part, Then il porte
`Authorization: Bearer <jeton d'accès courant>`. Given la configuration de la bibliothèque,
Then les jetons sont gardés **en mémoire** : après connexion, ni `localStorage` ni
`sessionStorage` ne contiennent de jeton d'accès, d'identité ou de rafraîchissement (seul
l'état transitoire du flux, sans jeton, y passe le temps de la redirection). Given le code de
`src/`, Then aucun secret de client (`client_secret`) n'y figure.

**AC-36 — Session expirée : on le dit, on ne boucle pas.**
Given une session dont le jeton est refusé, When un appel reçoit `401`, Then la session
locale est fermée, je suis conduit sur `/login` avec « Votre session a expiré.
Reconnectez-vous. », le cache des données est vidé, et l'appel n'est **pas** rejoué
automatiquement. Given un `401` reçu sur `/login`, Then aucune nouvelle redirection (pas de
boucle). Given le renouvellement silencieux qui échoue, Then le même écran.

**AC-37 — `403` : le refus de l'API s'affiche.**
Given un appel qui reçoit `403 FORBIDDEN`, Then l'écran affiche le `detail` de l'API dans le
bloc d'erreur habituel, la session reste ouverte, rien n'est rejoué.

**AC-38 — La navigation suit les rôles donnés par l'API.**
Given `GET /me` qui répond `roles: ["STORE"]`, Then la barre montre « Interventions » et
« Artisans », le nom de l'utilisateur et « Se déconnecter ». Given `roles: ["ARTISAN"]`, Then
« Interventions » seulement (libellé « Mes interventions »). Given `roles: ["CUSTOMER"]` ou
`[]`, Then aucune entrée de données et le message « Aucun écran n'est encore disponible pour
votre compte. ». Les entrées se déduisent de `Me.roles` par une table (`navigation.ts`) ; le
jeton n'est jamais décodé pour cela. Given un utilisateur qui saisit l'URL d'un écran qui
n'est pas dans sa navigation, Then l'écran se charge et affiche le refus de l'API (AC-37) :
le front ne prétend pas protéger.

**AC-39 — Les actions suivent ce que l'API autorise.**
Given le détail d'une intervention dont `allowedTransitions` vaut `["IN_PROGRESS"]`
(intervenant), Then seul « Démarrer » est proposé : ni « Annuler », ni « Déplanifier », ni
formulaire de planification. Given `allowedTransitions: []`, Then aucune action. Aucun test
de rôle n'apparaît dans les composants d'action : seule la liste de l'API compte.

**AC-40 — Se déconnecter.**
Given une session, When je clique « Se déconnecter », Then la déconnexion est demandée à
Keycloak (fin de session côté fournisseur, retour sur `/login`), les jetons en mémoire et le
cache des données sont vidés ; revenir en arrière dans le navigateur ne montre aucune donnée.

**AC-41 — La CSP n'ouvre que Keycloak.**
Given `nginx.conf`, Then `connect-src` vaut exactement `'self'` suivi de l'origine de
Keycloak (schéma, hôte, port ; pas de joker, pas de chemin), `form-action` reste `'self'`,
aucune directive `frame-src` n'est ajoutée, et la configuration ne contient toujours ni
`'unsafe-inline'` ni `'unsafe-eval'`. Given l'image Docker, Then la connexion complète
fonctionne dans un navigateur sans violation de CSP dans la console.

**AC-42 — Le détenteur d'un hold est nommé.**
Given un `409 SLOT_HELD` dont le `detail` vaut « Ce créneau est réservé par Camille Dupont
jusqu'à 10:05. », Then ce texte s'affiche tel quel dans le formulaire de planification,
saisie conservée. Given un hold posé, Then le formulaire indique « Créneau réservé pour vous
jusqu'à … » comme en 002 (le `heldBy` du hold est le mien).

**AC-81 — Limitation de débit : `429` affiché, jamais relancé** (ajouté le 2026-12-09 à la
demande de Momar ; contrat §4 `RATE_LIMITED`, §6.7).
Given `nginx.conf`, Then `/api/` est limité par adresse IP en deux zones, `api_read` (`GET`,
20 r/s, rafale 40) et `api_write` (`POST`, `PUT`, `PATCH`, `DELETE`, 5 r/s, rafale 10), au-delà
`429` avec un corps `application/problem+json` conforme au §4 (`code` `RATE_LIMITED`) et
`Retry-After: 1`, sans perdre les en-têtes de sécurité ni la CSP à nonce. Given un appel qui
reçoit `429 RATE_LIMITED`, Then l'écran affiche son `detail` dans le bloc d'erreur habituel, la
session reste ouverte, et l'appel n'est **pas** relancé (ni par le client, ni par TanStack
Query ; aucune réponse `4xx` n'est retentée). Given l'image Docker, Then une rafale au-delà
de la limite produit des `429` avec ce corps et cet en-tête (décompte dans le suivi).

**AC-82 — Violations CSP rapportées, ressources intègres** (ajouté le 2026-12-09 à la demande de
Momar ; contrat §6.8, E41).
Given `nginx.conf`, Then la CSP porte `report-uri /api/v1/csp-reports` (sans `report-to`, qui ferait
ignorer `report-uri` sur une origine HTTP), posée au niveau du serveur (donc aussi sur les `429`), et `/api/` transmet `X-Request-Id` (corrélation des journaux de l'API).
Given `npm run build`, Then chaque `<script src>` et `<link rel=stylesheet|modulepreload>` de
`dist/index.html` porte `integrity="sha384-…"` et `crossorigin`, et le build échoue sur une balise
sans empreinte ou avec une empreinte fausse. Given l'image Docker, Then le `sub_filter` du nonce ne
change pas les empreintes, l'application se charge dans un navigateur sans erreur d'intégrité, et une
violation provoquée arrive sur E41.

## Exigences non fonctionnelles

- Une seule dépendance ajoutée : la bibliothèque OIDC (plan §1). Client public : aucun secret.
- `src/shared/auth/` est le seul endroit qui connaît la bibliothèque ; `client.ts` reste le
  seul fichier qui appelle `fetch`.
- Aucun rôle n'est lu ailleurs que dans la réponse de E10.
- Lint, typecheck, tests, build verts ; `npm audit --audit-level=high` vert.
- Chaque `AC-xx` est cité par au moins un test (`scripts/check-harness.sh`).
