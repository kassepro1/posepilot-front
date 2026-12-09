# Todo — posepilot-front

Vue d'ensemble du dépôt. Le détail et les preuves d'une spec sont dans son `tracking.md`.

## En cours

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
- Tests de bout en bout (Playwright) contre le `docker compose` complet.
- Comparer le contrat avec celui du back en CI (aujourd'hui : en local seulement, le
  dépôt du back n'étant pas présent dans la CI du front).
- Mode sombre.

## Revue

Point d'étape 2026-12-09 (clôture après T15) : trois écrans livrés, 34 tests, AC-01 à AC-14
cités ; écarts au plan listés en plan §8 « Écarts décidés » (token `--danger`, E6 dans
`shared`, ESLint 9 / TypeScript 6, fonte auto-hébergée, nginx non-root).
