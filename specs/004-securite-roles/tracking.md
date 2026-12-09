# Suivi 004 — Connexion OIDC, rôles et affichage selon le rôle (front)

Spec : [spec.md](spec.md) · Plan : [plan.md](plan.md) · Tâches : [tasks.md](tasks.md)

Journal de reprise de cette spec. Mis à jour **après chaque étape**, avant la suivante.
Une étape n'est cochée qu'avec sa preuve plus bas.

## État courant

- **Phase** : **à coder**, implémentation terminée et prouvée de bout en bout (suite E2E, T19) ; statut « livrée » à poser après revue.
- **Dernière action** (2026-12-09) : T19, suite E2E Playwright verte trois fois contre la vraie pile, puis une quatrième sur une pile neuve plafonnée en mémoire ; chaque test vu rouge par sabotage ; trois défauts corrigés (P11).
- **Prochaine action** : revue de l'orchestrateur, premier passage du job CI `e2e` ; puis statut « livrée ».
- **Commande de vérification à relancer** : `npm run lint && npm run typecheck && npm test && npm run build && npm audit --audit-level=high && bash scripts/check-harness.sh`
- **Bloquant** : aucun.

## Étapes

- [x] 2026-12-09 — A01 : spec, plan, tâches rédigés ; contrat version 3 en place ; harnais vert, spec signalée « à faire »
- [x] 2026-12-09 — T01 : doc `oidc-client-ts` 3.5.0 lue (P1) ; dépendance installée ; `npm audit` : 0 vulnérabilité
- [x] 2026-12-09 — T02 : `renderAt` avec session simulée (`session`, `me`) ; faux `oidc.ts` ; **85/85 verts avant tout test neuf** (P2)
- [x] 2026-12-09 — T03 : `shared/auth/oidc.ts`, `session.ts` ; jetons en mémoire (P3, P4)
- [x] 2026-12-09 — T04 à T10 : tests AC-34 à AC-42 écrits, vus rouges (P3), code, verts (P5) ; sabotages (P4)
- [x] 2026-12-09 — T13 à T15 : AC-81 (limitation de débit, `429`), `AGENTS.md` §4 septies (P5, P7)
- [x] 2026-12-09 — T11a : commande complète, harnais, image Docker, `curl` CSP et rafale (P5, P6, P7)
- [x] 2026-12-09 — T16 à T18 : SRI, `report-uri`, `X-Request-Id`, matrice OWASP gardée par le harnais (P8, P9, P10)
- [x] 2026-12-09 — T19 (et T11) : suite E2E Playwright contre la vraie pile, job CI `e2e` (P11)

## Preuves

### P1 — Contrat de la bibliothèque lu (L1)

- Version : `npm view oidc-client-ts` → `version = '3.5.0'`, `time.modified = '2026-03-13'`, une dépendance (`jwt-decode ^4`).
- Sources : https://authts.github.io/oidc-client-ts/ (guide : `signinRedirect({ state })`, `url_state`) et la référence d'API de la 3.5.0 publiée dans le paquet, `node_modules/oidc-client-ts/dist/types/oidc-client-ts.d.ts` :
  `UserManagerSettings.userStore` (défaut **`sessionStorage`** → remplacé par `InMemoryWebStorage`),
  `OidcClientSettings.stateStore` (défaut **`localStorage`** → `sessionStorage` explicite),
  `automaticSilentRenew` (défaut `true`, une minute avant expiration), `monitorSession` (défaut `false`),
  `signinRedirect(args)`, `signinCallback(url)`, `signoutRedirect({ redirectMethod })`, `events.addUserLoaded / addUserUnloaded / addSilentRenewError`.
- Renouvellement sans iframe vérifié dans le code (`dist/esm/oidc-client-ts.js`, `signinSilent`) : `refresh_token` présent → `_useRefreshToken` ; sinon `silent_redirect_uri` exigé (non configuré → erreur → `silentRenewError` → session fermée, AC-36).
- Publication 3.5.0 de mars 2026 : pas de repli `keycloak-js` nécessaire.

### P2 — Tests existants verts avec le helper adapté (T02, avant le premier test neuf)

```
$ npm test
 Test Files  12 passed (12)
      Tests  85 passed (85)
```

### P3 — AC vus rouges avant le code

```
$ npm test        (tests AC-34 à AC-42 écrits ; client.ts, routes, Layout, navigation, nginx pas encore modifiés)
     × AC-35 — chaque appel porte Authorization: Bearer <jeton courant>, renouvellement compris
     × AC-36 — un 401 ferme la session une seule fois, sans rejouer l’appel
     × AC-38 — STORE : « Interventions », « Artisans », le nom et « Se déconnecter »
     × AC-38 — ARTISAN : « Mes interventions » seulement
     × AC-38 — CUSTOMER : aucune entrée de données, un message
     × AC-38 — sans rôle : aucune entrée de données, un message
     × AC-38 — une URL hors de la navigation se charge et affiche le refus de l’API (le front ne protège pas)
     × AC-41 — connect-src vaut exactement 'self' + l’origine de Keycloak ; form-action 'self' ; pas de frame-src ; aucun unsafe-*
     × AC-34 — sans session, toute page mène à /login … (×4)
     × AC-36 — un 401 ferme la session, mène à /login avec le message, vide le cache, ne rejoue pas
     × AC-40 — « Se déconnecter » vide le jeton et le cache, puis demande la fin de session à Keycloak
     × AC-37 — un 403 FORBIDDEN affiche le detail de l’API ; la session reste ouverte, rien n’est rejoué
     × AC-42 — hold posé (heldBy : moi) : … jeton joint au hold et à sa libération
 Test Files  6 failed | 10 passed (16)
      Tests  16 failed | 98 passed (114)
```

Verts d'emblée, dits tels quels : AC-37 (403 en lecture), AC-39 (actions), AC-42 (`SLOT_HELD`) décrivent un
comportement déjà livré en 001/002 (non-régression) ; `oidc.ts` et `session.ts` (T03) ont été écrits juste
avant leurs tests ; AC-81 a suivi la configuration nginx et un comportement déjà en place (`retry`). Tous
ceux-là sont prouvés par sabotage (P4).

### P4 — Sabotages (la garde mord, puis code restauré)

| Sabotage | Résultat |
|---|---|
| `userStore` retiré de `oidc.ts` (défaut `sessionStorage`) | `× AC-35 — les jetons restent en mémoire…` |
| verrou `if (accessToken === null) return` retiré de `sessionLost` | `× AC-36 — un 401 ferme la session une seule fois…`, `× AC-36 — un 401 sans session ouverte … pas de boucle` |
| `(role) => role === 'ARTISAN'` ajouté dans `StatusActions.tsx` | `× AC-39 — aucun test de rôle dans le code des features…` |
| `connect-src … https://*.example; frame-src …` dans `nginx.conf` | `× AC-41 — connect-src vaut exactement…` |
| garde de session neutralisée dans `Layout` | `× AC-34 — sans session, toute page mène à /login…` (×2) |
| `sessionStorage.setItem` et `{ store: localStorage }` dans `client.ts` | ESLint : 4 erreurs (`no-restricted-properties`, `no-restricted-globals`) |
| `add_header Retry-After 1` dans `@rate_limited` | `× AC-81 — deux zones par IP … sans add_header qui écraserait la CSP` |
| `retry` qui retente les `429` | `× AC-81 — aucune réponse 4xx (429 compris) n’est retentée…`, `× AC-81 — un 429 RATE_LIMITED … n’est pas relancé` |

### P5 — Commande complète et harnais (2026-12-09, après T13 à T15)

```
$ npm run lint          (aucune erreur)
$ npm run typecheck     (aucune erreur)
$ npm test
 Test Files  17 passed (17)
      Tests  118 passed (118)
$ npm run build
dist/assets/index-By2-A9Vk.js   703.49 kB │ gzip: 216.62 kB
✓ built in 507ms
$ npm audit --audit-level=high
found 0 vulnerabilities
$ bash scripts/check-harness.sh
check-harness : VERT — 6 spec(s) « à faire », non vérifiée(s) : leurs AC seront exigés dès le premier test ou la première tâche cochée.
```

La 004 n'est plus parmi les specs « à faire » : AC-34 à AC-42 et AC-81 sont exigés et cités. Trois
relances de `npx vitest run` : `Tests 118 passed (118)` ×3. Bundle : 216,6 kB gzip (197,5 kB en 003 ; +19 kB
pour `oidc-client-ts` et `jwt-decode`).

### P6 — CSP et en-têtes sur l'image Docker (`docker build -t posepilot-front:spec004 .`)

```
$ curl -sI http://127.0.0.1:3404/interventions
HTTP/1.1 200 OK
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'nonce-6bf3aa41ee49ed9bf3dbeff4ff6b6830'; img-src 'self'; font-src 'self'; connect-src 'self' http://localhost:8081; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
X-Frame-Options: DENY
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
(pas de Retry-After sur une 200)
nonce de l'en-tête : nonce-c4c88e1e3ef83605dfb319f1b1850b0f ; index.html : csp-nonce" content="c4c88e1e3ef83605dfb319f1b1850b0f
__CSP_NONCE__ restant : 0 ; « unsafe » dans l'en-tête : 0 ; « frame-src » : 0
bundle : 1 × http://localhost:8081/realms/posepilot, 1 × posepilot-front
```

Note : la chaîne `client_secret` apparaît 43 fois dans le bundle : ce sont les **noms de paramètres** du
code d'`oidc-client-ts` (clients confidentiels), pas une valeur ; aucun secret n'est configuré (AC-35 sur `src/`).

### P7 — Limitation de débit sur l'image (AC-81)

Image `posepilot-front:spec004` sur un réseau Docker, API simulée (`nginx:alpine` aliasé `api`, `200` partout).

```
== GET x100 en parallèle (zone api_read : 20 r/s, rafale 40)
     43 200
     57 429
== POST x40 en parallèle (zone api_write : 5 r/s, rafale 10)
     11 200
     29 429
== un 429 complet
HTTP/1.1 429 Too Many Requests
Content-Type: application/problem+json
Content-Security-Policy: default-src 'self'; … style-src 'self' 'nonce-5509814a2b9a08a6d09e24d1f38f4063'; … connect-src 'self' http://localhost:8081; … frame-ancestors 'none'
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
X-Frame-Options: DENY
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
Retry-After: 1

{"type":"about:blank","title":"Too Many Requests","status":429,"detail":"Trop de requêtes. Patientez un instant avant de réessayer.","instance":"/api/v1/interventions/3/holds/x","code":"RATE_LIMITED"}
== instance hostile (POST /api/v1/a%22b"c)
{… "instance":"/api/", "code":"RATE_LIMITED"}
== statique (/) x100 : 100 200 (non limité)
== GET pendant que la zone d'écriture est saturée : 200 (zones indépendantes)
```

### P8 — SRI (AC-82)

```
$ node scripts/sri.mjs --check          (build précédent, sans empreintes : vu rouge d'abord)
sri : sans integrity : <script type="module" crossorigin src="/assets/index-By2-A9Vk.js">
sri : sans integrity : <link rel="stylesheet" crossorigin href="/assets/index-CoHd2hHk.css">
sri : ROUGE — 2 erreur(s)          exit=1
$ npm run build
sri : empreintes posées sur 2 ressource(s) de dist/index.html
sri : VERT — empreintes vérifiées sur 2 ressource(s) de dist/index.html
<script integrity="sha384-Bki3FYowGHUMNSthpjbqthaRWOmyaCVj10Wy7ZlcUykbzWHGv4yCFyPbWzNkpPc7" type="module" crossorigin src="/assets/index-By2-A9Vk.js"></script>
```

| Sabotage de `dist` (copie) | Résultat de `--check` |
|---|---|
| un octet ajouté à la feuille de style après le build | `empreinte fausse pour /assets/index-CoHd2hHk.css` → `ROUGE`, exit 1 |
| `integrity` retirées | `ROUGE — 2 erreur(s)` |
| `<link rel="modulepreload">` ajouté sans `integrity` ni `crossorigin` | `ROUGE — 2 erreur(s)` |
| `<script src="/../package.json">` | `ressource hors de … : /../package.json` → `ROUGE` |
| `&& node scripts/sri.mjs --check` retiré de `build` | `× AC-82 — le build pose puis vérifie l’intégrité…` |

Image (`docker build` : `sri : VERT` dans le build), page servie **après** `sub_filter` du nonce, empreintes
recalculées sur les fichiers servis par nginx :
```
OK /assets/index-By2-A9Vk.js
OK /assets/index-CoHd2hHk.css
csp-nonce" content="500783e22b7d96bdac0d7b5b0e451f1e     (__CSP_NONCE__ restant : 0)
```

### P9 — Rapports CSP et corrélation (AC-82)

Tests vus rouges avant la configuration :
```
     × AC-82 — la CSP envoie ses violations à E41 … 
     × AC-82 — nginx transmet à l’API un identifiant de corrélation par requête (X-Request-Id)
      Tests  2 failed | 4 passed (6)
```
Image et API simulée (`nginx:alpine`, journal `x-request-id=$http_x_request_id`) :
```
200 : Content-Security-Policy: … frame-ancestors 'none'; report-uri /api/v1/csp-reports
429 : HTTP/1.1 429 Too Many Requests / Content-Type: application/problem+json
      Content-Security-Policy: … 'nonce-424ee2659b5b49f821e70fad9ff0a613' … report-uri /api/v1/csp-reports
      X-Content-Type-Options: nosniff / Retry-After: 1
API simulée : GET /api/v1/me x-request-id=42f88263acf07a3a6377446709c54412
```
Navigateur (Chromium piloté par Playwright) sur l'image, `http://127.0.0.1:3404/interventions/3` :
```
URL : /login?returnTo=%2Finterventions%2F3 ; bouton « Se connecter » ; h1 rgb(91, 45, 139) (styles appliqués)
<style data-emotion> : nonce de 32 caractères sur chacun ; script et feuille : integrity sha384-…, crossOrigin "anonymous"
localStorage : 0 clé, sessionStorage : 0 clé ; console : 0 message (0 erreur, 0 avertissement)
violation provoquée (<style> sans nonce) → console : « Applying inline style violates … style-src 'self' 'nonce-…' »
API simulée : POST /api/v1/csp-reports x-request-id=7055c829080938bfe879117eac30a984 ct=application/csp-report
```
Capture : [captures/image-login-sri.png](captures/image-login-sri.png).

Essai écarté : avec `report-to csp-endpoint` + `Reporting-Endpoints`, la même violation n'a produit **aucun**
rapport en 60 s (Chromium ignore `report-uri` quand `report-to` est là, et n'envoie rien par l'API Reporting
sur cette origine HTTP) ; la même image sans `report-to` : rapport reçu en moins de 2 s. D'où AC-82 : `report-uri`
seul, `report-to` absent (testé).

### P10 — Matrice OWASP gardée par le harnais (T18)

```
$ (A06 remplacé par « **non couvert** » dans AGENTS.md) bash scripts/check-harness.sh
ECHEC : AGENTS.md §4 septies : « non couvert » interdit : | A06 Composants vulnérables | …
ECHEC : AGENTS.md §4 septies : ligne sans preuve automatique : | A06 Composants vulnérables | …
check-harness : ROUGE
$ (restauré) bash scripts/check-harness.sh
check-harness : VERT — 6 spec(s) « à faire », non vérifiée(s) : …
```
Test des en-têtes (A05) : vu rouge sur une `location` qui ajoute un en-tête, et sur `USER nginx` retiré.
Il a aussi attrapé un **commentaire** de `nginx.conf` qui contenait le mot cherché (leçon L6) : commentaire
reformulé, garde intacte.

### Commande complète après T16 à T18

```
$ npm run lint && npm run typecheck      (aucune erreur)
$ npm test
 Test Files  17 passed (17)
      Tests  122 passed (122)
$ npm run build
dist/assets/index-By2-A9Vk.js   703.49 kB │ gzip: 216.62 kB
sri : VERT — empreintes vérifiées sur 2 ressource(s) de dist/index.html
$ npm audit --audit-level=high
found 0 vulnerabilities
$ bash scripts/check-harness.sh
check-harness : VERT — 6 spec(s) « à faire », non vérifiée(s) : leurs AC seront exigés dès le premier test ou la première tâche cochée.
```

### P11 — Suite E2E Playwright contre la vraie pile (T19, couvre T11)

Pile : `docker compose -p posepilot-e2e --env-file .env.example up -d --build --wait` depuis `../posepilot-api`
(`POSTGRES_HOST_PORT=55432` : 5432 est pris sur cette machine). Suite : `set -a; . ../posepilot-api/.env.example;
set +a; npm run e2e`. `@playwright/test` 1.65.2 épinglé, Chromium, un worker.

**Premiers essais : trois défauts réels trouvés**, invisibles aux tests unitaires :

| Essai | Constat | Correction et garde |
|---|---|---|
| E2E 5, E2E 6 | Keycloak : « L'URI de redirection est invalide » à la déconnexion (`post_logout_redirect_uri` = `/login`, non enregistré ; le realm enregistre `http://localhost:3000/`) | `post_logout_redirect_uri` = `<origine>/` ; AC-35 (`oidc.test.ts`) |
| E2E 4 | renouvellement refusé (`400`) mais l'écran reste sur `/interventions` : `main.tsx` n'appelait pas `connectSession` (seul le helper de test le faisait) | `connectSession(router, queryClient)` dans `main.tsx` ; test AC-36 vu rouge puis vert (leçon L12) |
| E2E 6 | console : `No HydrateFallback element provided to render during initial hydration` (retour de Keycloak) | `hydrateFallbackElement` sur `/auth/callback` et `/logout` ; test AC-34 vu rouge puis vert |
| E2E 2, E2E 3 | `page.goto` après connexion : rechargement, jetons en mémoire perdus, `/login` (comportement voulu, plan §3) | les tests naviguent dans l'application ; l'URL saisie à la main passe par « Se connecter », Keycloak rend la main sans mot de passe (session SSO) |

**Trois exécutions consécutives** (pile existante, après corrections) :
```
run 1:  8 passed (15.8s)
run 2:  8 passed (16.5s)
run 3:  8 passed (16.3s)
  ✓  1 E2E 1 — AC-34, AC-38 : connexion réelle (code + PKCE) de chaque rôle, menu, nom et rôle dans la barre (5.2s)
  ✓  2 E2E 2 — AC-38, AC-37 : martin ne voit que ses interventions ; l’URL d’une intervention d’un autre affiche le 404 de l’API (1.6s)
  ✓  3 E2E 3 — AC-37 : un CUSTOMER sur un écran de pilotage voit le refus 403 de l’API, session conservée (644ms)
  ✓  4 E2E 4 — AC-36 : session révoquée chez Keycloak → renouvellement refusé → /login « session expirée », sans boucle (2.3s)
  ✓  5 E2E 5 — AC-40 : déconnexion → session Keycloak fermée, retour arrière sans donnée (902ms)
  ✓  6 E2E 6 — AC-41, AC-82 : parcours complet sans erreur ni violation CSP ; nonce présent, scripts chargés avec SRI (928ms)
  ✓  7 E2E 7 — AC-81 : une rafale d’écritures sature nginx ; le detail du 429 s’affiche, sans relance (3.6s)
  ✓  8 E2E 8 — AC-35 : après connexion, aucun jeton dans localStorage, sessionStorage ni les cookies de l’application (580ms)
```
**Quatrième exécution, pile neuve** (`down -v` puis `up --build`) avec les plafonds mémoire du compose :
```
  8 passed (17.2s)
posepilot-e2e-front-1     8.582MiB / 64MiB
posepilot-e2e-api-1     297.3MiB / 512MiB
posepilot-e2e-postgres-1 48.62MiB / 256MiB
posepilot-e2e-keycloak-1 628.1MiB / 1GiB
postgres, keycloak, api, front : OOMKilled=false restarts=0
```
Puis `down -v` (volume et réseau supprimés), aucun conteneur `posepilot-e2e` ni Chromium restant.

**Chaque test vu rouge par sabotage.** Code du front servi par Vite (`E2E_BASE_URL=http://localhost:5173`,
origine enregistrée dans le realm) ; nginx modifié à chaud dans le conteneur du front (`docker cp` + `nginx -s reload`).
Tout est restauré, puis vert :

| Sabotage | Test rouge |
|---|---|
| `navigation.ts` : `ARTISAN` voit aussi « Artisans » | E2E 1 (`Error: martin`) |
| `ErrorMessage` : message générique au lieu du `detail` | E2E 2, E2E 3 (`toHaveText` échoue) |
| `silentRenewError` ignoré (`session.ts`) ; et, avant correction, `connectSession` absent de `main.tsx` | E2E 4 (`toHaveURL /login?expired=1` échoue) |
| `logout()` local seulement, sans `signoutRedirect` | E2E 5 (Keycloak rend la main sans mot de passe : délai dépassé) |
| CSP sans nonce dans `style-src` ; et, avant correction, l'avertissement `HydrateFallback` | E2E 6 |
| `limit_req` retirés de `nginx.conf` | E2E 7 (pas de `429`, alerte absente) |
| `userStore` en `localStorage` (`oidc.ts`) | E2E 8 (`expect(storage.local).toEqual([])`) |

**CI** : job `e2e` de `.github/workflows/ci.yml` (après `test`) : dépôt de l'API extrait à côté (même schéma que
`harness`), `npx playwright install --with-deps chromium`, pile `up -d --build --wait`, suite avec les variables de
`.env.example`, journaux de la pile + rapport + traces en artefact sur échec, `down -v` toujours. Pas encore exécuté
sur GitHub (rien n'est poussé).

**Commande complète après T19** :
```
$ npm run lint && npm run typecheck      (aucune erreur ; e2e/ vérifié par tsconfig.e2e.json)
$ npm test
 Test Files  17 passed (17)
      Tests  124 passed (124)
$ npm run build
dist/assets/index-DCpKJlkr.js   703.77 kB │ gzip: 216.72 kB
sri : VERT — empreintes vérifiées sur 2 ressource(s) de dist/index.html
$ npm audit --audit-level=high
found 0 vulnerabilities
$ bash scripts/check-harness.sh
check-harness : VERT — 6 spec(s) « à faire », non vérifiée(s) : leurs AC seront exigés dès le premier test ou la première tâche cochée.
```

## Comment jouer T11 à la main (désormais automatisé par la suite E2E)

1. Depuis `../posepilot-api` : `docker compose up --build` (realm `posepilot` importé, Keycloak sur
   `http://localhost:8081`, front sur `http://localhost:3000`). Ou en dev : `docker compose up -d postgres keycloak`,
   API lancée, puis `npm run dev` ici (`http://localhost:5173`).
2. Fenêtre privée, console ouverte, `http://localhost:3000/interventions/3` : attendu `/login` (« PosePilot »,
   « Se connecter »), aucun appel `/api/` dans l'onglet Réseau.
3. « Se connecter » → page Keycloak → `camille` : retour sur `/interventions/3`. Réseau : `/api/v1/me` et E2 avec
   `Authorization: Bearer …`. Barre : « Interventions », « Artisans », « Camille Dupont · Magasin ». Stockage
   (DevTools > Application) : `localStorage` vide, `sessionStorage` sans `access_token` / `id_token` /
   `refresh_token`. Console : **aucune** violation de CSP. Capture.
4. « Se déconnecter » → Keycloak → `/login` ; bouton Précédent : aucune donnée. Puis `martin` : « Mes
   interventions » seulement ; ouvrir `/artisans` à la main : bloc d'erreur avec le `detail` du `403`.
5. Session : onglet ouvert plus de 5 minutes → renouvellement silencieux (requête `token` vers Keycloak, pas de
   déconnexion). Puis révoquer la session dans la console d'administration Keycloak (Sessions → Sign out) :
   au renouvellement suivant ou à la prochaine action, `/login` avec « Votre session a expiré. Reconnectez-vous. »,
   sans boucle.
6. Retour en erreur : `http://localhost:3000/auth/callback?error=access_denied&state=x` → « La connexion a échoué. »
7. Rafale réelle : `seq 100 | xargs -P 50 -I{} curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/api/v1/me | sort | uniq -c` → des `401` puis des `429`.
