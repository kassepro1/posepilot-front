# Tâches 002 — Rendez-vous par demi-journée et concurrence (front)

Spec : [spec.md](spec.md) · Plan : [plan.md](plan.md) · Suivi : [tracking.md](tracking.md)

Règle : pour chaque tâche, écrire d'abord le test qui cite l'AC, le voir rouge, coder,
le voir vert, puis cocher ici **et** noter la preuve dans le suivi. Une case cochée sans
preuve dans le suivi est une case fausse. `docs/contrat-api.md` est une copie : il se lit,
il ne se modifie pas ici.

## Spec (architecte)

- [x] A01 — `spec.md`, `plan.md`, `tasks.md`, `tracking.md` ; contrat version 2 recopié en `docs/contrat-api.md` ; `AGENTS.md` §3 bis, §4 ter et §4 quater ; harnais adapté (contrat, unicité des AC, valeurs de `Trade`) et vu rouge. (tous)

## Socle

- [x] T01 — Types et réponses simulées au contrat version 2 (`slot`, `version`, `Slot`, `Hold`) ; tests de la 001 adaptés et de nouveau verts (34). (AC-15, AC-17)
- [x] T02 — `client.ts` : `DELETE`, réponse `204`, option `keepalive`. (AC-20)
- [x] T03 — `shared/ui/useDebouncedValue.ts`, `SLOT_LABELS`, formats date + créneau et heure. (AC-15, AC-23)

## Conventions de code (retours de Momar)

- [x] T20 — `Trade` en anglais : `TRADES`, clés de `TRADE_LABELS`, réponses simulées, tests ; contrôle 5 du harnais vert. À faire en premier, avec T01. (AC-29)
- [x] T21 — Table de traduction unique : `ACTION_LABELS` rejoint `shared/ui/labels.ts`, `features/interventions/labels.ts` supprimé, aucun libellé d'enum en dur dans un composant. (AC-29)

## Liste

- [x] T04 — Créneau dans la table. (AC-15)
- [x] T05 — `listParams` : liste blanche de `q`, `dateFrom`, `dateTo`. (AC-23, AC-24)
- [x] T06 — Champ « Rechercher » temporisé à 300 ms. (AC-23)
- [x] T07 — Filtres « Du » / « Au », intervalle invalide sous le champ, requête suspendue. (AC-24, AC-25)

## Détail

- [x] T08 — Créneau dans les informations ; `version` dans E3. (AC-15, AC-17)
- [x] T09 — `StaleVersionNotice` et « Recharger » (E3 et E4). (AC-18)
- [x] T10 — Formulaire de planification : créneau, E5 avec `slot`, E4 avec `slot` et `version`. (AC-16)
- [x] T11 — `useSlotHold` : pose temporisée, libération, sérialisation, démontage. (AC-19, AC-20)
- [x] T12 — Créneau tenu par un autre, hold expiré. (AC-21)

## Validations et double soumission

- [x] T13 — `validation.ts` (artisans, interventions) et leurs tests. (AC-26, AC-27)
- [x] T14 — Formulaires en `noValidate`, messages locaux et serveur sous le champ, routage des codes de date. (AC-26, AC-27, AC-28)
- [x] T15 — Anti double soumission sur les trois mutations. (AC-22)

## Livraison

- [x] T16 — `npm run lint && npm run typecheck && npm test && npm run build` verts ; `bash scripts/check-harness.sh` vert ; sorties dans le suivi. (tous)
- [x] T17 — Contre le vrai back (`docker compose up --build` depuis `posepilot-api`) : planifier matin puis après-midi ; deux onglets sur la même intervention (« modifiée entre-temps ») ; deux onglets sur le même créneau (créneau tenu par un autre, artisan qui disparaît de la liste) ; `DELETE` relayé par nginx ; `StrictMode` sans double hold ; captures dans le suivi. (tous)
- [x] T18 — Revue des règles d'interface (`AGENTS.md` §4) sur les écrans modifiés, captures. (AC-15, AC-18)
- [x] T19 — Clôture : `tasks/todo.md` (revue), leçons, écarts au plan §10.
