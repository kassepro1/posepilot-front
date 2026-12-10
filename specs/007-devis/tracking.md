# Suivi 007 — Devis (front)

Spec : [spec.md](spec.md) · Plan : [plan.md](plan.md) · Tâches : [tasks.md](tasks.md)

Journal de reprise de cette spec. Mis à jour **après chaque étape**, avant la suivante.
Une étape n'est cochée qu'avec sa preuve plus bas.

## État courant

- **Phase** : **à coder**, implémentation terminée et prouvée : tests unitaires (AC-57 à AC-64) et suite
  E2E contre la vraie pile (API 007) ; statut « livrée » à poser après revue.
- **Dernière action** (2026-12-10) : T01 à T08.
- **Prochaine action** : revue humaine ; commit par l'orchestrateur.
- **Commande de vérification à relancer** : `npm run lint && npm run typecheck && npm test && npm run build && npm audit --audit-level=high && bash scripts/check-harness.sh` ; E2E : pile **neuve** (voir P7).
- **Bloquant** : aucun.

## Étapes

- [x] 2026-12-09 — A01 : spec, plan, tâches rédigés ; contrat version 3 en place ; harnais vert, spec signalée « à faire »
- [x] 2026-12-09 — T01 : types, fixtures (exemple du contrat), libellés, `formatCents` (P1, P2)
- [x] 2026-12-09 — T02 à T06 : liste, éditeur et `parseEuros`, envoi, vue client et décision, bloc « Devis » du détail d'intervention (P2 à P4)
- [x] 2026-12-10 — T07 : commande complète, charge, E2E 13 et 14 sur pile neuve, captures 30 à 38 (P5 à P8)
- [x] 2026-12-10 — T08 : `AGENTS.md` (matrice OWASP, ligne A04 montants), leçons L18 à L22, `tasks/todo.md`

## Preuves

**P1 — tests existants adaptés (changement voulu par la spec, plan « Écarts »).** Fixtures de détail avec
`schedulable` et `quote` ; navigation, `Layout`, E2E 1, 9, 10 : entrée « Devis » / « Mes devis » ;
AC-14 : 13 tabulations au lieu de 12 (une entrée de menu de plus) ; E2E 6 et 7 passent par
`acceptQuoteAsStore` (D17). Aucune assertion affaiblie.

**P2 — rouge avant le code.** `format.test.ts` + `labels.test.ts` : 9 failed ; `validation.test.ts` :
`Tests 30 failed | 13 passed (43)` ; écrans : `Test Files 7 failed | 26 passed (33)`,
`Tests 53 failed | 277 passed (330)`. Ajouts ultérieurs vus rouges : lien du devis selon la navigation
(`1 failed | 53 passed (54)`), action dominante AC-63 (`1 failed | 54 passed (55)`).

**P3 — vert.** `Test Files 33 passed (33)`, `Tests 337 passed (337)` (223 avant la spec).

**P4 — sabotages** (code modifié, tests relancés, code restauré) :

| # | Sabotage | Rouge |
|---|---|---|
| S1 | total TTC recalculé localement | 3 tests |
| S2 | total de ligne calculé pendant l'édition | 18 tests |
| S3 | `parseEuros` par flottant (`Number(x) * 100`) | 7 tests |
| S4 | `quote.status === 'ACCEPTED'` dans un composant | 1 test (garde de source AC-62) |
| S5 | « Planifier » selon `allowedTransitions` sans `schedulable` | 1 test (AC-62) |
| S6 | `disabled` retiré de « Confirmer » (la garde `busy` seule ne suffit pas à rougir : couverte par `disabled`) | 1 test (AC-61) |
| S7 | acceptation sans confirmation | 5 tests |
| S8 | total envoyé avec les lignes | 2 tests |

**P5 — commande complète.** lint vert, typecheck vert, `Tests 337 passed (337)`, build :
`dist/assets/index-*.js 768.49 kB │ gzip: 233.76 kB` (006 : 228,54 kB gzip ; +5 kB), `sri : VERT —
empreintes vérifiées sur 2 ressource(s)`, `npm audit --audit-level=high` : `found 0 vulnerabilities`,
`check-harness : VERT` (007 n'est plus « à faire »).

**P6 — sous charge.** 4 processus `yes`, 6 × `npx vitest run` : 6 × `Tests 336 passed (336)` (avant
l'ajout du test AC-63 d'action dominante). Le test « 50 lignes » dépassait 5 s avant la mémorisation des lignes (L21).

**P7 — E2E contre la vraie pile.** Après la fin du `mvnw verify` du back (aucun conteneur dans `docker ps`) :
`POSTGRES_HOST_PORT=55432 docker compose -p posepilot-e2e --env-file .env.example up -d --build --wait`,
puis `E2E_CAPTURES=1 npx playwright test --workers=1 --project=chromium` : `14 passed (33.2s)` (E2E 1 à 14),
puis `down -v`. Deux défauts trouvés et corrigés en route (L22) : E2E 13 planifiait avec Atelier Martin
(E2E 2 voyait une intervention de trop) ; `acceptQuoteAsStore` lisait le titre avant l'arrivée sur le détail.

**P8 — E2E vus rouges par sabotage** (image du front reconstruite, pile neuve) : « Planifier » affiché sans
`schedulable` → E2E 13 `expect(...'Planifier').toHaveCount(0)` en échec (ligne 47) ; un titre rendu sur
l'erreur du devis → E2E 14 `heading level 1 toHaveCount(0)` en échec (ligne 194). Code restauré, pile neuve,
suite verte (P7).

**Contrat §7.1 précisé par le coordinateur** : couvert par le comportement existant. Boutons selon
`allowedActions` seuls (intervention annulée : aucun) ; 409 `QUOTE_NOT_DECIDABLE` et
`QUOTE_ALREADY_ACCEPTED` : `detail` affiché et devis rechargé (tests AC-61) ; `decided_by` jamais affiché.

**Captures** (pile neuve, une seule exécution, `animations: 'disabled'`) :
`docs/captures/30-intervention-sans-devis.png` à `38-liste-devis.png`. Relues : trois défauts visuels
corrigés avant la dernière prise (texte masqué d'accessibilité qui débordait, `width: 1` = 100 % en `sx` ;
messages d'erreur coupés mot à mot dans des colonnes trop étroites ; « Annuler l'intervention » rendu en
action dominante).
