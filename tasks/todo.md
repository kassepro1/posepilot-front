# Todo — posepilot-front

Vue d'ensemble du dépôt. Le détail et les preuves d'une spec sont dans son `tracking.md`.

## En cours

- [ ] **Spec 003 — Passage à Material UI et CSP à nonce** (`specs/003-material-ui/`)
  - [x] Spec (AC-30 à AC-33), plan, tâches, suivi ; MUI 9.6.0 + Emotion installés (2026-12-09)
  - [x] Thème unique `src/app/theme.ts`, `theme.css` et `Field.tsx` supprimés ; écrans en MUI
  - [x] CSP `style-src 'self' 'nonce-$request_id'` + `sub_filter`, cache Emotion à nonce ; prouvé par `curl` et navigateur
  - [x] Tout vert : 85 tests, lint, typecheck, build, audit, harnais, image Docker (T07)
  - [ ] Revue visuelle contre le vrai back (T09) ; bundle 197,5 kB gzip (+80 kB) à surveiller

- [ ] **Spec 002 — Rendez-vous par demi-journée et concurrence** (`specs/002-rendez-vous-concurrence/`)
  - [x] Spec (AC-15 à AC-29), plan, tâches, suivi rédigés ; contrat version 2 recopié dans `docs/contrat-api.md` (2026-12-09)
  - [x] `AGENTS.md` : §3 bis conventions de code, §4 ter réservations et concurrence, §4 quater validations
  - [x] Harnais adapté (contrat en fichier, unicité des AC, valeurs de `Trade`) et vu rouge, essayé dans les deux sens
  - [x] `Trade` en anglais, table de traduction unique, types au contrat version 2 (T20, T21, T01 à T03)
  - [x] Liste : créneau, recherche temporisée, filtres de date (T04 à T07)
  - [x] Détail : `version`, « modifiée entre-temps », créneau, holds (T08 à T12)
  - [x] Validation locale, erreurs serveur sous le champ, anti double soumission (T13 à T15)
  - [x] Tout vert : 81 tests, harnais, `docker build .` (T16, 2026-12-09)
  - [ ] Vrai back à deux onglets, revue d'interface en navigateur, clôture (T17 à T19)

## Livré (reste noté dans son suivi)

- [ ] **Spec 001 — Écrans de pilotage** (`specs/001-ecrans-pilotage/`)
  - [x] Spec, plan (design, contrat recopié), tâches et suivi rédigés (2026-12-09)
  - [x] Harnais posé : `AGENTS.md`, gardes, CI, `check-harness.sh` vu rouge (2026-12-09)
  - [x] Passage au code demandé par Momar (2026-12-09) ; validation formelle de la spec à confirmer
  - [x] T01 à T12, T13b, sécurité S01 à S06 (2026-12-09) — preuves P3 à P6 du suivi
  - [~] T13 revue design faite sur un faux back (P7) ; T14 harnais vert en local, CI non lancée
  - [ ] T15 — vérification contre le vrai back (attend `posepilot-api`)

## Ensuite (pistes, sans spec : ne pas coder)

- Écran « relevé terrain et synthèse IA » : saisie d'un relevé (mesures, photos,
  remarques) et affichage de la synthèse proposée par l'API. Hors périmètre de la démo ;
  demandera une spec dans les deux dépôts.
- Création d'une intervention.
- Compte à rebours et renouvellement d'un hold, si 5 minutes se révèlent trop courtes.
- Tests de bout en bout (Playwright) contre le `docker compose` complet.
- Comparer le contrat avec celui du back en CI (aujourd'hui : en local seulement, le
  dépôt du back n'étant pas présent dans la CI du front).
- Mode sombre.

## Revue

Point d'étape 2026-12-09 (clôture après T15) : trois écrans livrés, 34 tests, AC-01 à AC-14
cités ; écarts au plan listés en plan §8 « Écarts décidés » (token `--danger`, E6 dans
`shared`, ESLint 9 / TypeScript 6, fonte auto-hébergée, nginx non-root).

## Revue de clôture, spec 002 (2026-12-09)
- Livré : créneaux, version et `STALE_VERSION`, holds avec debounce et libération, anti double soumission, filtres `q` / Du / Au, validations locales et erreurs serveur sous le champ, `Trade` en anglais via `labels.ts`. 81 tests, harnais vert, vérification de bout en bout contre le vrai back (voir le `tracking.md` de la 002).
- Pistes : compte à rebours et renouvellement du hold ; authentification JWT (côté back) ; table en cartes sur mobile au lieu du défilement horizontal.
