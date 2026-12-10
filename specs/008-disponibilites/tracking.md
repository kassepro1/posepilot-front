# Suivi 008 — Disponibilités et indisponibilités des intervenants (front)

Spec : [spec.md](spec.md) · Plan : [plan.md](plan.md) · Tâches : [tasks.md](tasks.md)

Journal de reprise de cette spec. Mis à jour **après chaque étape**, avant la suivante.
Une étape n'est cochée qu'avec sa preuve plus bas.

## État courant

- **Phase** : **à coder**, implémentation terminée et prouvée : tests unitaires (AC-65 à AC-70) et suite E2E contre
  la vraie pile (API 008) ; statut « livrée » à poser après revue.
- **Dernière action** (2026-12-10) : T01 à T09.
- **Prochaine action** : revue humaine ; commit par l'orchestrateur.
- **Commande de vérification à relancer** : `npm run lint && npm run typecheck && npm test && npm run build && npm audit --audit-level=high && bash scripts/check-harness.sh` ; E2E : pile **neuve** (P7).
- **Bloquant** : aucun côté front.

## Étapes

- [x] 2026-12-09 — A01 : spec, plan, tâches rédigés ; contrat version 3 en place ; harnais vert, spec signalée « à faire »
- [x] 2026-12-10 — T01 à T07 : types (`DayOfWeek`, `Conflict`, `Availability`), `ApiError.conflicts`, `DAY_LABELS`, grille, formulaire et liste des absences, conflit, accès, `OUTSIDE_AVAILABILITY` (P1 à P5)
- [x] 2026-12-10 — T08 : précisions de l'orchestrateur (P6), E2E 15 à 17 vus rouges par sabotage puis suite complète verte sur pile neuve, captures 39 à 44 (P7 à P9)
- [x] 2026-12-10 — T09 : `AGENTS.md` (§4 sexies, matrice OWASP : A03, A01, nouvelle ligne A04 « intégrité du planning », A04 rafales ; §5), leçon L23, `tasks/todo.md`

## Preuves

**Contrat lu** : `docs/contrat-api.md` v3 §1 (`DayOfWeek`), §2 `Availability`, §3.5 (E32 à E35), §4 (`conflicts`,
`DATE_IN_PAST` / `DATE_TOO_FAR` visent `dateFrom` pour E34), §5.5 ; `diff` avec `../posepilot-api/docs/contrat-api.md` :
identiques. Aucune anomalie relevée dans le contrat.

**P1 — tests existants adaptés (changement voulu par la spec : « la navigation de l'ARTISAN gagne « Mes disponibilités »).**
`navigation.test.ts`, `Layout.test.tsx`, `MyAppointmentsPage.test.tsx` : la liste attendue gagne l'entrée, une ligne
par assertion, aucune retirée. E2E 1 et E2E 12 : même chose. E2E 6, 7 et 13 : la date de planification passe par
`weekdayFrom` (jour ouvré ; leçon L23), aucune assertion touchée.

**P2 — rouge avant le code** (stubs de `validation.ts` et des libellés, pour échouer sur l'assertion et non sur l'import) :
`Test Files 10 failed | 26 passed (36)`, `Tests 34 failed | 335 passed (369)`. Deux tests neufs étaient verts d'emblée,
dit tel quel : AC-70 « hold refusé (OUTSIDE_AVAILABILITY) » (comportement 002 déjà en place : artisan vidé, E5 relu) et
AC-66 « saisie valide sans erreur » (le stub renvoyait `{}`).

**P3 — vert.** `Test Files 36 passed (36)`, `Tests 371 passed (371)` après P6 (337 avant la spec, aucun affaibli).
Sous charge (4 processus `yes`) : 6 × `npx vitest run` → voir P10.

**P4 — sabotages** (code modifié, tests relancés, code restauré) :

| # | Sabotage | Rouge |
|---|---|---|
| S1 | corps du `PUT weekly` modifié | 1 test (AC-65) |
| S2 | bouton « Forcer » dans le conflit | 2 tests (AC-67) |
| S3 | référence du conflit sans lien | 2 tests (AC-67) |
| S4a | `disabled` retiré de « Enregistrer la semaine type » | 1 test (AC-65) |
| S4b | garde `busy` seule retirée | 0 (couverte par `disabled`, comme 007 S6) |
| S5 | `slot: ''` au lieu de `null` (journées entières) | 2 tests (AC-66) |
| S6 | « Retirer » sans confirmation | 2 tests (AC-68) |
| S7 | `OUTSIDE_AVAILABILITY` sans relecture de E5 | 1 test (AC-70) |
| S8 | entrée « Mes disponibilités » retirée du menu | 5 tests (AC-38, AC-55, AC-69) |
| S9 | disponibilité calculée : une absence décoche « Lundi matin » | 3 tests (AC-65) |
| S10 | erreur de champ serveur aussi affichée en alerte | 1 test (AC-66) |

**P5 — commande complète.** lint vert, typecheck vert (`tsc -b`, E2E compris), `Tests 369 passed (369)` (371 après P6), build :
`dist/assets/index-*.js 779.53 kB │ gzip: 236.82 kB` (007 : 233,76 kB gzip ; +3 kB), `sri : VERT — empreintes vérifiées
sur 2 ressource(s)`, `npm audit --audit-level=high` : `found 0 vulnerabilities`, `check-harness : VERT — 2 spec(s)
« à faire »` (008 n'est plus « à faire »). `grep -rlP '[\x{00a0}\x{202f}]' src` : vide (L20).

**P6 — précisions de l'orchestrateur (2026-12-10, contrat inchangé, `diff` des deux copies : identiques).**
`DATE_TOO_FAR` peut venir de « Du » ou de « Au » : il s'affiche sous les deux dates (`DATE_IN_PAST` sous « Du ») ;
test AC-66 neuf vu rouge (`1 failed | 27 passed (28)`) puis vert. Seul E33 porte la `version` : la fiche n'est
plus relue qu'après E33. `conflicts` limité à 20, `detail` (total réel) affiché tel quel : test AC-67 à 20 entrées
(vert d'emblée : l'affichage le permettait déjà, dit tel quel). `OUTSIDE_AVAILABILITY` : affiché par son `detail`
(AC-70, test de planification). Suite : `Tests 371 passed (371)`, lint et `tsc -b` verts.

**P7 — E2E contre la vraie pile.** Après la fin des tests Maven du back (617 verts selon le coordinateur ; `docker ps`
vide) : `POSTGRES_HOST_PORT=55432 docker compose -p posepilot-e2e --env-file .env.example up -d --build --wait`,
puis `E2E_CAPTURES=1 npx playwright test --workers=1 --project=chromium`. Première passe : `1 failed | 16 passed`
(E2E 11 attendait encore l'ancien menu de `nouveau`, ligne 78 : liste complétée). Pile neuve (`down -v` puis `up`) :
**`17 passed (39.0s)`** (E2E 1 à 17), puis `down -v`.

**P8 — E2E vus rouges par sabotage** (image du front reconstruite avec trois sabotages typés, pile neuve,
`npx playwright test e2e/disponibilites.e2e.ts`) : `3 failed` —
E2E 15 : `slot` envoyé `AFTERNOON` au lieu de `null` → `toStrictEqual` du corps de E34 en échec (ligne 69) ;
E2E 16 : lien du conflit vers une autre adresse → `toHaveAttribute('href', '/interventions/…')` en échec (ligne 148) ;
E2E 17 : titre rendu sur le `404` → `heading level 1 toHaveCount(0)` en échec (ligne 184).
Un premier essai de sabotage (import devenu inutile) avait cassé le build de l'image : non compté, refait. Code
restauré (`git diff` des trois fichiers vide par rapport à la version testée, `tsc -b` vert), pile neuve, P7.

**P9 — captures** (pile neuve, une seule exécution, `animations: 'disabled'`) : `docs/captures/39-mes-disponibilites.png`,
`40-absence-validation.png`, `41-absence-posee.png`, `42-planification-sans-martin.png`, `43-disponibilites-magasin.png`,
`44-conflit-absence.png`. Relues : grille lisible (cases cochées + fond `action.selected`, jamais la couleur seule),
conflit avec `detail` de l'API, lien `INT-2026-0005 · 12/12/2026 matin` et consigne, aucun bouton pour passer outre.

**Écart à T08** : « puis `camille` déplanifie » n'est pas joué en E2E : déplanifier `INT-2026-0005` retirerait un
rendez-vous de martin que E2E 2 compte (leçon L22). La déplanification est prouvée par les E2E et tests de la 002 ;
le conflit, ses liens et l'absence de contournement par E2E 16.
