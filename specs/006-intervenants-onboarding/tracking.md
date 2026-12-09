# Suivi 006 — Intervenants : type, SIRET, onboarding et espace intervenant (front)

Spec : [spec.md](spec.md) · Plan : [plan.md](plan.md) · Tâches : [tasks.md](tasks.md)

Journal de reprise de cette spec. Mis à jour **après chaque étape**, avant la suivante.
Une étape n'est cochée qu'avec sa preuve plus bas.

## État courant

- **Phase** : **à coder**, implémentation terminée et prouvée : tests unitaires (AC-49 à AC-56) et suite
  E2E contre la vraie pile (API 006) ; statut « livrée » à poser après revue.
- **Dernière action** (2026-12-09) : T01 à T11.
- **Prochaine action** : revue humaine ; commit par l'orchestrateur.
- **Commande de vérification à relancer** : `npm run lint && npm run typecheck && npm test && npm run build && npm audit --audit-level=high && bash scripts/check-harness.sh` ; E2E : pile **neuve** (voir P7).
- **Bloquant** : aucun.

## Étapes

- [x] 2026-12-09 — A01 : spec, plan, tâches rédigés ; contrat version 3 en place ; harnais vert, spec signalée « à faire »
- [x] 2026-12-09 — T01 : types, fixtures (`trade` → `trades`), libellés ; 171 tests existants verts (P1)
- [x] 2026-12-09 — T02 à T09 : tests écrits d'abord, vus rouges (P2), code, verts (P3) ; sabotages (P4)
- [x] 2026-12-09 — T10 : commande complète (P5), stabilité sous charge (P6), E2E contre la vraie pile (P7, P8), captures 18 à 29
- [x] 2026-12-09 — T11 : `AGENTS.md` (§2 rejouabilité, §4 septies, §5), leçons L15 à L17, `tasks/todo.md`

## Preuves

**P1 — T01, tests existants.** Après le passage au contrat v3 (types, fixtures, libellés) : `Tests 171 passed (171)`.
Tests existants adaptés (aucune assertion retirée) : `ArtisansPage.test.tsx` (le formulaire choisit
« Employé » et coche « Cuisine » ; corps attendu `{ name, trades, phone, engagementType, siret: null }` ;
ordre clavier Nom → type → métiers → Téléphone ; erreur de métier sur le groupe « Métiers ») ;
`navigation.test.ts`, `Layout.test.tsx` et E2E 1 (menu ARTISAN « Mes rendez-vous », « Mon profil »,
accueil `/my/appointments` : changement voulu par la spec, plan « Écarts »).

**P2 — rouge avant le code.** `validation.test.ts` : `Tests 9 failed | 6 passed (15)` ; écrans :
`Test Files 6 failed | 20 passed (26)`, `Tests 49 failed | 174 passed (223)`. Le test AC-56 « tables de
libellés complètes » passait déjà (libellés posés en T01) : prouvé par sabotage (S12).

**P3 — vert.** `Test Files 26 passed (26)`, `Tests 223 passed (223)` (171 existants + 52 nouveaux).

**P4 — sabotages** (code de l'application modifié, test ciblé relancé, code restauré) :

| # | Sabotage | Rouge |
|---|---|---|
| S1 | `siret` envoyé pour un employé | 2 tests AC-49 |
| S2 | clé de Luhn toujours juste | 5 tests (AC-49, AC-54) |
| S3 | actions affichées sans `allowedActions` | 6 tests (AC-52, AC-54, AC-56) |
| S4 | le code d'invitation renvoyé par la mutation (cache) | AC-51 « traces » |
| S5 | `onMutate` garde le code saisi | AC-53 « le code n'est gardé nulle part » |
| S6 | E6 appelé sur la liste générale quel que soit le menu | AC-38 « E6 n'est pas appelé » |
| S7 | bouton d'action non désactivé pendant l'envoi | AC-52 double clic |
| S8 | fiche renvoyée non posée en cache (version) | 5 tests (AC-52, AC-54) |
| S9 | « Mes rendez-vous » sans `dateFrom` | AC-55 |
| S10 | motif de refus non affiché | 2 tests (AC-52, AC-54) |
| S11 | filtre `onboardingStatus` inversé | AC-50 |
| S12 | libellé `INSEE_NOTICE` retiré | AC-56 tables de libellés |
| S13 | pièce non validée avant envoi | AC-54 |
| S14 | motif non validé avant envoi | AC-52 |
| S15 | SIRET affiché pour un employé | 3 tests (AC-14, AC-49) |
| S16 | 409 `SIRET_ALREADY_USED` non placé sous le champ | AC-49 |

**P5 — commande complète.** lint vert, typecheck vert, `Tests 223 passed (223)`, build :
`dist/assets/index-*.js 748.50 kB │ gzip: 228.54 kB` (005 : 219,6 kB gzip ; +9 kB), `sri : VERT —
empreintes vérifiées sur 2 ressource(s)`, `npm audit --audit-level=high` : `found 0 vulnerabilities`,
`check-harness : VERT` (006 n'est plus « à faire » : AC-49 à AC-56 exigés et cités).

**P6 — sous charge (L14, L16).** 4 processus `yes`, 6 × `npx vitest run` : 6 × `Tests 223 passed (223)`.
Avant correction (frappe touche par touche), 3 à 5 tests AC-26 / AC-49 dépassaient 5 s.

**P7 — E2E contre la vraie pile.** `POSTGRES_HOST_PORT=55432 docker compose -p posepilot-e2e --env-file
.env.example up -d --build --wait` (API 006 terminée, aucun conteneur Testcontainers en cours), puis
`E2E_CAPTURES=1 npx playwright test` : `12 passed (26.3s)` (E2E 1 à 12), puis `down -v`.
**Rejouabilité** : E2E 11 lie `nouveau` avec un code à usage unique ; un compte lié ne se relie pas.
Rejouée sur la même pile, E2E 11 s'arrête avec « le compte nouveau est déjà lié à une fiche : rejouer
sur une pile neuve (docker compose -p posepilot-e2e down -v, puis up) ». Le job CI `e2e` part toujours
d'une pile neuve ; `AGENTS.md` §2 le dit.

**P8 — E2E vues rouges par sabotage** (image du front reconstruite avec le sabotage) : SIRET envoyé
avec ses espaces → E2E 11 `Expected: 201 Received: 400` ; E6 appelé sur la liste générale → E2E 12
`+ "GET /api/v1/artisans"` (appels à E6 et `403` attendus vides). Code restauré, pile neuve, suite verte (P7).

**Captures** (pile neuve, une seule exécution) : `docs/captures/18-artisans.png` à `29-mon-profil-valide.png`.
Prises avec `animations: 'disabled'` : sans cela, un badge qui change de ton (« À contrôler ») était saisi
au milieu de sa transition, presque illisible.
