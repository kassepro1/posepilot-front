# Tâches 004 — Connexion OIDC, rôles et affichage selon le rôle (front)

Spec : [spec.md](spec.md) · Plan : [plan.md](plan.md) · Suivi : [tracking.md](tracking.md)

Règle : pour chaque tâche, écrire d'abord le test qui cite l'AC, le voir rouge, coder, le
voir vert, puis cocher ici **et** noter la preuve dans le suivi. Le contrat est déjà en
version 3 : il se code, il ne se modifie pas sans le noter (plan, « Décisions »). Au premier
test écrit, passer le statut de `spec.md` à « à coder » (le harnais vérifie alors tous les AC).

## Spec (architecte)

- [x] A01 — `spec.md`, `plan.md`, `tasks.md`, `tracking.md` ; contrat version 3. (tous)

- [x] T01 — Doc de `oidc-client-ts` lue et notée ; dépendance installée ; `npm audit` vert. (tous)
- [x] T02 — `renderApp` avec session et `Me` simulés ; les 85 tests existants verts. (AC-35)
- [x] T03 — `shared/auth/oidc.ts`, `session.ts` ; jetons en mémoire. (AC-35)
- [x] T04 — `/login`, `/auth/callback`, garde de route, `returnTo` en liste blanche. (AC-34)
- [x] T05 — `client.ts` : en-tête, `401`. (AC-35, AC-36)
- [x] T06 — `403` affiché. (AC-37)
- [x] T07 — E10, `navigation.ts`, barre supérieure. (AC-38)
- [x] T08 — Actions selon `allowedTransitions` ; `SLOT_HELD` nommé. (AC-39, AC-42)
- [x] T09 — Déconnexion. (AC-40)
- [x] T10 — CSP `connect-src`, `.env.example`. (AC-41)
- [x] T11a — Commande complète, harnais, image Docker (CSP `curl`, nonce, rafale `429`). (tous)
- [x] T11 — Vrai back et vrai Keycloak, joué par la suite E2E (T19) ; capture du navigateur : suivi P9 : connexion des comptes `camille` et `martin`, session expirée, console sans violation de CSP ; captures. (tous)
- [x] T12 — `AGENTS.md` (spec en cours), `tasks/lessons.md`, `tasks/todo.md`.

## Ajout du 2026-12-09 (demande de Momar)

- [x] T13 — Limitation de débit nginx : zones `api_read` / `api_write`, `429` au format du contrat, `Retry-After`, en-têtes conservés ; rafale prouvée sur l'image. (AC-81)
- [x] T14 — Front : `429` affiché, jamais relancé ; aucun `4xx` retenté par TanStack Query ; tests. (AC-81)
- [x] T15 — `AGENTS.md` §4 septies : OWASP Top 10 et risques du client, chaque ligne avec sa preuve ou « non couvert » ; `react/no-danger` déjà en ESLint (CI), stockages renforcés. (AC-81, AC-34 à AC-41)

## Second ajout du 2026-12-09 (demande de Momar)

- [x] T16 — SRI : `scripts/sri.mjs` dans `npm run build` (pose et vérifie), sabotages ; image Docker et navigateur. (AC-82)
- [x] T17 — CSP : `report-uri /api/v1/csp-reports` (aussi sur les `429`), `X-Request-Id` vers l'API ; `report-to` écarté (HTTP) ; rapport reçu par E41 depuis un navigateur. (AC-82)
- [x] T18 — Matrice OWASP : aucune ligne « non couvert », une preuve automatique par ligne, contrôle 6 de `check-harness.sh` ; test des en-têtes et de `USER nginx`. (AC-41, AC-82)
- [x] T19 — Suite E2E Playwright (`e2e/securite.e2e.ts`, 8 tests) contre la pile `docker compose`, job CI `e2e` : connexion par rôle, cloisonnement (404), 403, session révoquée, déconnexion, console sans violation CSP (nonce, SRI), `429`, jetons hors stockage et cookies ; verte 3 fois, chaque test vu rouge par sabotage. (AC-34 à AC-41, AC-81, AC-82)
