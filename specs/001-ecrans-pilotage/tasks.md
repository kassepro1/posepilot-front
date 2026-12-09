# Tâches 001 — Écrans de pilotage

Spec : [spec.md](spec.md) · Plan : [plan.md](plan.md) · Suivi : [tracking.md](tracking.md)

Règle : pour chaque tâche, écrire d'abord le test qui cite l'AC, le voir rouge, coder,
le voir vert, puis cocher ici **et** noter la preuve dans le suivi. Une case cochée sans
preuve dans le suivi est une case fausse.

## Socle

- [x] T01 — Projet Vite 8, React 19, TypeScript strict, ESLint, Vitest ; scripts npm du plan §1 ; `.nvmrc` (lu par la CI) ; proxy `/api`. (socle)
- [x] T02 — `shared/api` : `client.ts`, `ApiError`, types `Page` et `ProblemDetail`. (AC-13)
- [x] T03 — `app/` : router, providers, barre supérieure « PosePilot », `theme.css` avec les tokens du plan §4. (AC-14)
- [x] T04 — `shared/ui` : `StatusBadge`, `ErrorMessage`, `Loading`, `EmptyState`, `labels.ts`. (AC-04, AC-14)

## Interventions

- [x] T05 — `features/interventions/types.ts` et `api.ts`, calqués sur le contrat. (AC-01, AC-13)
- [x] T06 — Page liste : tableau et états. (AC-01, AC-04)
- [x] T07 — Filtres dans l'URL et pagination. (AC-02, AC-03)
- [x] T08 — Page détail : informations, historique, actions issues d'`allowedTransitions`. (AC-05, AC-06)
- [x] T09 — Changement de statut et affichage du refus. (AC-07)
- [x] T10 — Formulaire de planification dans la page de détail. (AC-08, AC-09, AC-10)

## Artisans

- [x] T11 — `features/artisans/types.ts`, `api.ts`, page liste. (AC-11)
- [x] T12 — Formulaire de création et erreurs par champ. (AC-12, AC-14)

## Livraison

- [~] T13 — Revue design : chaque règle du plan §4 relue sur les trois écrans, captures dans le suivi. (AC-14)
- [x] T13b — `Dockerfile` multi-stage et `nginx.conf` selon le plan §7. (livraison)
- [~] T14 — `bash scripts/check-harness.sh` vert et CI verte. (tous les AC) — CI : non lancée (pas de push), mêmes commandes vertes en local (P5).
- [x] T15 — Vérification contre le vrai back (`docker compose up --build` depuis `posepilot-api`) : les trois écrans parcourus, un 409 de planification provoqué, captures ou sorties dans le suivi. (tous les AC)

## Ajout 2026-12-09 — Sécurité d'abord (consigne de Momar)

- [x] S01 — Section « Sécurité d'abord » dans `AGENTS.md` (§4 bis), chaque règle avec sa vérification.
- [x] S02 — ESLint : `react/no-danger`, `no-eval`, `no-new-func`, `no-implied-eval`, stockage navigateur interdit.
- [x] S03 — Liste blanche des paramètres d'URL (`listParams.ts`) et tests.
- [x] S04 — Test : HTML renvoyé par l'API affiché en texte.
- [x] S05 — nginx : CSP `'self'`, en-têtes, `server_tokens off`, non-root ; fonte auto-hébergée.
- [x] S06 — CI : `npm audit --audit-level=high`.

T13 : revue faite sur captures **avec un faux back local** (données du contrat) ; à refaire
contre le vrai back avec T15.
