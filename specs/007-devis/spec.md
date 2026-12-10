# Spec 007 — Devis (front)

Statut : **à coder** — périmètre et choix arrêtés par Momar le 2026-12-09 ; ils ne se
rediscutent pas.
Plan : [plan.md](plan.md) · Tâches : [tasks.md](tasks.md) · Suivi : [tracking.md](tracking.md) ·
Contrat (version 3, copie) : [docs/contrat-api.md](../../docs/contrat-api.md) §2 (`QuoteSummary`, `QuoteDetail`), §3.4, §7

Pendant côté API : `../posepilot-api/specs/007-devis/`. Dépend de la
[spec 005](../005-clients-interventions/spec.md).

## Besoin

Le magasin rédige un devis ligne à ligne, l'envoie, et voit sa réponse. Le client lit son
devis et l'accepte ou le refuse. **Aucun montant n'est calculé par l'écran** : chaque total
affiché est celui que l'API a renvoyé.

## Périmètre

Dans la spec : liste des devis ; création et édition d'un brouillon ; envoi ; vue client
avec accepter et refuser ; bloc « Devis » et condition de planification dans le détail
d'intervention ; formatage des montants.

Hors spec : PDF, impression, e-mail ; aperçu des totaux avant enregistrement.

## Ce qui change dans les specs précédentes

- AC-08, AC-09, AC-16 : le formulaire de planification s'affiche quand `schedulable` vaut
  `true` (au lieu de « `allowedTransitions` contient `SCHEDULED` ») ; le reste est inchangé (AC-62).
- AC-38 : la navigation gagne « Devis » (`ADMIN`, `STORE`) et « Mes devis » (`CUSTOMER`).

## Critères d'acceptation

Numérotation continue après la 006 (AC-49 à AC-56).

**AC-57 — Lister les devis.**
Given l'écran « Devis », Then une table (numéro, intervention, client, statut en badge avec
libellé, valable jusqu'au, total TTC), paginée, filtrable par statut (`status` envoyé à
l'API, y compris `EXPIRED`). Les montants s'affichent en euros au format français
(`209335` → « 2 093,35 € ») par une seule fonction de `format.ts`. Chargement, vide, erreur traités.

**AC-58 — Rédiger un brouillon sans rien calculer.**
Given le formulaire de devis, Then je peux ajouter et retirer des lignes (désignation,
quantité, prix unitaire HT en euros, taux de TVA parmi 5,5 %, 10 %, 20 %), 50 au plus. Sans
ligne, avec une désignation vide, une quantité nulle, à trois décimales ou au-delà de
9999,99, un prix négatif : message sous le champ, aucune requête. When j'enregistre, Then
`POST /interventions/{id}/quotes` (ou `PUT /quotes/{id}` avec `version`) part avec, par ligne,
`description`, `quantity`, `unitPriceExclTaxCents` (le prix saisi converti en centimes
entiers, sans erreur de flottant : `19,90` → `1990`) et `vatRate` — **et aucun total**. Les
totaux, la ventilation de TVA et le total de chaque ligne affichés sont **ceux de la
réponse** : Given une réponse simulée dont `totalInclTaxCents` vaut `1` (incohérent exprès),
Then l'écran affiche « 0,01 € ». Tant que des lignes modifiées ne sont pas enregistrées, les
totaux affichés sont marqués « avant modification ».

**AC-59 — Envoyer.**
Given un devis dont `allowedActions` contient `SEND`, When « Envoyer au client », Then
`POST /quotes/{id}/send` avec `version`, puis le devis s'affiche en lecture seule avec sa
date de validité. Given `allowedActions` sans `EDIT`, Then aucun champ n'est modifiable.
`409 QUOTE_NOT_EDITABLE` : `detail` affiché ; `409 STALE_VERSION` : « modifié entre-temps » +
« Recharger ».

**AC-60 — Vue client : lire, accepter, refuser.**
Given un `CUSTOMER`, Then « Mes devis » liste ses devis (E25) ; le détail montre les lignes,
la ventilation de TVA, les trois totaux et « Valable jusqu'au … ». Given `allowedActions`
qui contient `ACCEPT` et `REFUSE`, Then deux boutons ; chacun demande une confirmation dans
la page (« Confirmer l'acceptation du devis DEV-… de 2 093,35 € ») avant d'envoyer
`POST …/accept` ou `…/refuse` avec `version`. Given `allowedActions: []`, Then aucun bouton,
et le statut (« Accepté », « Refusé », « Expiré ») est affiché.

**AC-61 — Refus de l'API sur une décision.**
Given `409 QUOTE_EXPIRED`, `QUOTE_NOT_DECIDABLE` ou `QUOTE_ALREADY_ACCEPTED`, Then le `detail`
s'affiche et le devis est relu ; `409 STALE_VERSION` : message et « Recharger ». Un double
clic sur « Confirmer » n'envoie qu'une requête.

**AC-62 — Le détail d'intervention montre le devis et ne propose de planifier que si l'API le dit.**
Given un détail avec `quote: { number, status }`, Then un bloc « Devis » affiche le numéro
(lien vers le devis), et son statut. Given `schedulable: true`, Then le formulaire de
planification est proposé ; `false`, Then il ne l'est pas. Given un `409 QUOTE_NOT_ACCEPTED`
malgré tout, Then le `detail` s'affiche. Aucun composant ne compare lui-même le statut du devis.

**AC-63 — Créer un devis depuis une intervention.**
Given un détail d'intervention et un utilisateur dont la navigation contient « Devis », Then
un bouton « Créer un devis » mène au formulaire (AC-58). `409 INTERVENTION_NOT_QUOTABLE` ou
`QUOTE_ALREADY_ACCEPTED` : `detail` affiché, saisie conservée.

**AC-64 — Libellés.**
Given `labels.ts`, Then `QuoteStatus`, `VatRate` (« 5,5 % », « 10 % », « 20 % ») et
`QuoteAction` ont leur table complète. Une désignation contenant du HTML s'affiche comme du texte.

## Exigences non fonctionnelles

- Aucune addition, multiplication ni arrondi de montant dans `src/` hors la conversion
  euros ↔ centimes de la saisie et de l'affichage (`format.ts`), testée.
- Chaque `AC-xx` est cité par au moins un test (`scripts/check-harness.sh`).
