# Contrat API PosePilot

**Version 3** — specs 004 à 010 « Sécurité, clients, intervenants, devis, disponibilités,
événements, pilotage » (2026-12-09). Version 2 : spec 002. Version 1 : spec 001.

Ce fichier est **la seule source du contrat**. Il vit dans `posepilot-api/docs/contrat-api.md`
et se recopie **à l'identique, fichier entier**, dans `posepilot-front/docs/contrat-api.md`.
Tout changement se fait dans le dépôt de l'API d'abord, puis se recopie (`cp`).
`scripts/check-harness.sh` compare les deux fichiers octet pour octet quand les deux dépôts
sont côte à côte. Le journal des versions est en §10.

La version 3 est livrée par étapes : chaque endpoint, champ ou code porte la spec qui le
livre (colonne « Spec » du §3, mention « (spec 00x) » ailleurs). Tant qu'une spec n'est pas
livrée, ses éléments n'existent pas dans l'API ; le reste du contrat s'applique tel quel.

## 1. Généralités

- Préfixe : `/api/v1`. JSON UTF-8. **Authentification obligatoire** : jeton porteur OIDC
  (`Authorization: Bearer <access token>`), voir §6.
- Identifiants : entiers (`number`), sauf `holdId`, `eventId` et `sub` (UUID, `string`).
- Dates : `scheduledDate`, `date`, `dateFrom`, `dateTo`, `validUntil`, `expiresOn`, `weekStart`
  au format `YYYY-MM-DD` ; `createdAt`, `at`, `expiresAt`, `sentAt`, `decidedAt`, `occurredAt`
  en ISO-8601 UTC (suffixe `Z`, précision non contractuelle).
- « Aujourd'hui » est la date du serveur en zone `Europe/Paris`. Une semaine va du lundi au
  dimanche.
- Un champ sans valeur est présent et vaut `null` (jamais omis).
- **Montants** : entiers en centimes d'euro (`...Cents`). Jamais de nombre à virgule pour un
  montant. Tout total est calculé par le serveur (§7) ; le client n'en envoie aucun.
- Tout identifiant du contrat (champ, paramètre, valeur d'enum, code d'erreur) est en anglais.
  Seuls `detail`, `errors[].message` et `Notification.message` sont en français ; les libellés
  affichés sont traduits par le front.
- Enums (valeurs exactes, en majuscules) :
  - `Trade` : `KITCHEN`, `BATHROOM`, `CARPENTRY`, `FLOORING`
  - `InterventionStatus` : `TO_SCHEDULE`, `SCHEDULED`, `IN_PROGRESS`, `DONE`, `CANCELLED`
  - `Slot` (demi-journée) : `MORNING`, `AFTERNOON`
  - `Role` : `ADMIN`, `STORE`, `ARTISAN`, `CUSTOMER`
  - `EngagementType` (spec 006) : `EMPLOYEE`, `SELF_EMPLOYED`
  - `OnboardingStatus` (spec 006) : `INVITED`, `DOCUMENTS_PENDING`, `UNDER_REVIEW`, `ACTIVE`, `REJECTED`
  - `DocumentType` (spec 006) : `DECENNIAL_INSURANCE`, `PROFESSIONAL_LIABILITY`, `KBIS`,
    `INSEE_NOTICE`, `EMPLOYMENT_CONTRACT`
  - `Requirement` (spec 006) : `TRADES`, `SIRET`, `INSURANCE`, `COMPANY_REGISTRATION`, `EMPLOYMENT_CONTRACT`
  - `ArtisanAction` (spec 006) : `EDIT`, `SUBMIT`, `APPROVE`, `REJECT`, `INVITE`
  - `QuoteStatus` (spec 007) : `DRAFT`, `SENT`, `ACCEPTED`, `REFUSED`, `EXPIRED`
  - `VatRate` (spec 007) : `VAT_5_5` (5,5 %), `VAT_10` (10 %), `VAT_20` (20 %)
  - `QuoteAction` (spec 007) : `EDIT`, `SEND`, `ACCEPT`, `REFUSE`
  - `DayOfWeek` (spec 008) : `MONDAY`, `TUESDAY`, `WEDNESDAY`, `THURSDAY`, `FRIDAY`, `SATURDAY`, `SUNDAY`
  - `EventType` (spec 009) : voir §8.2
  - `SlotState` (spec 010) : `FREE`, `HELD`, `BUSY`, `OFF`
  - `InterventionSort` (spec 005) : `CREATED_DESC`, `SCHEDULED_ASC`
- Transitions autorisées d'une intervention (ordre contractuel du champ `allowedTransitions`) :

| Depuis | Vers |
|---|---|
| `TO_SCHEDULE` | `SCHEDULED`, `CANCELLED` |
| `SCHEDULED` | `IN_PROGRESS`, `TO_SCHEDULE`, `CANCELLED` |
| `IN_PROGRESS` | `DONE`, `CANCELLED` |
| `DONE` | aucune |
| `CANCELLED` | aucune |

- Le passage vers `SCHEDULED` se fait uniquement par `POST .../schedule` (E4).
- `SCHEDULED → TO_SCHEDULE` (déplanification) remet `scheduledDate`, `slot` et `artisan` à `null`.
- Un **créneau** est un triplet (artisan, `scheduledDate`, `slot`). Il est **occupé** quand une
  intervention `SCHEDULED` ou `IN_PROGRESS` le porte. Un artisan a au plus une intervention
  par créneau (pas d'over-booking) ; il peut en avoir une le matin et une autre l'après-midi.
- Une date de rendez-vous (E4, E5, E8) va d'aujourd'hui (inclus) à aujourd'hui + 1 an (inclus).
- Un artisan est **planifiable** quand `active` vaut `true` **et** (spec 006)
  `onboardingStatus` vaut `ACTIVE`.

## 2. Objets

`Me` (spec 004)
```json
{ "sub": "00000000-0000-4000-8000-000000000002", "name": "Camille Dupont", "roles": ["STORE"], "artisanId": null, "customerId": null }
```
`roles` : rôles reconnus par le serveur pour ce jeton (§6.2). `artisanId` / `customerId` :
fiche liée au compte (§6.4), ou `null`. `customerId` vaut toujours `null` avant la spec 005.

`Artisan`
```json
{
  "id": 1, "name": "Atelier Martin", "trades": ["KITCHEN"], "phone": "0612345678", "active": true,
  "engagementType": "SELF_EMPLOYED", "siret": "81234567600017", "onboardingStatus": "ACTIVE"
}
```
Jusqu'à la spec 006 : `"trade": "KITCHEN"` (un seul métier) à la place de `trades`, et pas de
`engagementType`, `siret`, `onboardingStatus`. `siret` vaut `null` pour un `EMPLOYEE`.

`ArtisanProfile` (spec 006) : tous les champs d'`Artisan`, plus :
```json
{
  "version": 3,
  "linked": true,
  "documents": [
    { "type": "DECENNIAL_INSURANCE", "reference": "AXA-2026-778899", "expiresOn": "2027-06-30" },
    { "type": "KBIS", "reference": "RCS Lyon 812 345 676", "expiresOn": null }
  ],
  "missingRequirements": [],
  "rejectionReason": null,
  "allowedActions": ["EDIT", "SUBMIT"]
}
```
`linked` : un compte utilisateur est lié à la fiche. `missingRequirements` : ce qui manque pour
soumettre (§6.5), calculé par le serveur. `allowedActions` : actions permises **à l'appelant**
dans l'état courant et pour son rôle ; le front n'en déduit aucune lui-même. `SUBMIT` y figure
même si `missingRequirements` n'est pas vide : E20 répond alors `409 ONBOARDING_INCOMPLETE`, et le
front affiche `missingRequirements` à côté de l'action.

`Invitation` (spec 006)
```json
{ "invitationCode": "Q7M2-K9XD-4TPA-W3HC-N8RZ-5LVB", "expiresAt": "2026-12-16T09:00:00Z" }
```

`Customer` (spec 005)
```json
{ "id": 4, "name": "Mme Durand", "email": "durand@example.org", "phone": "0611223344", "address": "12 rue des Lilas, 69003 Lyon" }
```
`email`, `phone` et `address` peuvent valoir `null` pour un client repris des données
d'avant la spec 005.

`InterventionSummary`
```json
{
  "id": 3,
  "reference": "INT-2026-0003",
  "customerId": 4,
  "customerName": "Mme Durand",
  "address": "12 rue des Lilas, 69003 Lyon",
  "trade": "KITCHEN",
  "status": "SCHEDULED",
  "scheduledDate": "2026-12-15",
  "slot": "MORNING",
  "artisan": { "id": 1, "name": "Atelier Martin" },
  "createdAt": "2026-12-01T09:30:00Z"
}
```
`customerId` : spec 005. `address` est l'adresse du chantier (elle peut différer de celle du client).

`InterventionDetail` : tous les champs d'`InterventionSummary`, plus :
```json
{
  "version": 4,
  "allowedTransitions": ["IN_PROGRESS", "TO_SCHEDULE", "CANCELLED"],
  "schedulable": false,
  "quote": { "id": 7, "number": "DEV-2026-0007", "status": "ACCEPTED" },
  "history": [
    { "from": "TO_SCHEDULE", "to": "SCHEDULED", "at": "2026-12-02T14:05:00Z" }
  ]
}
```
`history` est trié par `at` croissant ; il est vide (`[]`) tant qu'aucun changement de
statut n'a eu lieu. Pour une intervention non planifiée, `scheduledDate`, `slot` et `artisan`
valent `null` ; `scheduledDate` et `slot` sont toujours renseignés ou `null` ensemble.
`version` est un entier ≥ 0 qui change à chaque modification de l'intervention ; sa valeur
n'a pas d'autre sens que « égale ou différente » (voir §5.1).
`allowedTransitions` (spec 004) ne contient que les transitions permises **à l'appelant** :
tableau des transitions pour `ADMIN` et `STORE` ; son intersection avec `IN_PROGRESS`, `DONE`
pour l'`ARTISAN` de l'intervention ; `[]` pour un `CUSTOMER`.
`schedulable` (spec 007) : `true` si l'appelant peut planifier maintenant (rôle `ADMIN` ou
`STORE`, statut qui autorise `SCHEDULED`, devis accepté). `quote` (spec 007) : le devis
`ACCEPTED` de l'intervention, sinon le plus récent visible par l'appelant, sinon `null`.

`Hold`
```json
{ "holdId": "7c0e1f0a-4a1e-4f0b-9a57-0c1d2e3f4a5b", "expiresAt": "2026-12-09T09:05:00Z", "heldBy": "Camille Dupont" }
```
`heldBy` (spec 004) : nom du collaborateur qui a posé le hold.

`QuoteSummary` (spec 007)
```json
{
  "id": 7, "number": "DEV-2026-0007", "interventionId": 3, "interventionReference": "INT-2026-0003",
  "customerName": "Mme Durand", "status": "SENT", "validUntil": "2027-01-08",
  "totalExclTaxCents": 189477, "totalVatCents": 19858, "totalInclTaxCents": 209335,
  "createdAt": "2026-12-09T10:00:00Z"
}
```

`QuoteDetail` (spec 007) : tous les champs de `QuoteSummary`, plus :
```json
{
  "version": 2,
  "lines": [
    { "description": "Pose de parquet (m²)", "quantity": 12.5, "unitPriceExclTaxCents": 4599, "vatRate": "VAT_10", "lineExclTaxCents": 57488 },
    { "description": "Pose de cuisine", "quantity": 1, "unitPriceExclTaxCents": 120000, "vatRate": "VAT_10", "lineExclTaxCents": 120000 },
    { "description": "Plinthes", "quantity": 3, "unitPriceExclTaxCents": 3333, "vatRate": "VAT_20", "lineExclTaxCents": 9999 },
    { "description": "Joint d'étanchéité", "quantity": 1, "unitPriceExclTaxCents": 1990, "vatRate": "VAT_5_5", "lineExclTaxCents": 1990 }
  ],
  "vatBreakdown": [
    { "vatRate": "VAT_5_5", "baseExclTaxCents": 1990, "vatCents": 109 },
    { "vatRate": "VAT_10", "baseExclTaxCents": 177488, "vatCents": 17749 },
    { "vatRate": "VAT_20", "baseExclTaxCents": 9999, "vatCents": 2000 }
  ],
  "sentAt": "2026-12-09T10:05:00Z",
  "decidedAt": null,
  "allowedActions": ["ACCEPT", "REFUSE"]
}
```
`lines` garde l'ordre de saisie. `vatBreakdown` est trié par taux croissant et ne porte que les
taux utilisés. `validUntil`, `sentAt` valent `null` tant que le devis est `DRAFT`.
`allowedActions` : actions permises **à l'appelant** dans l'état courant. Cet exemple est
l'exemple de référence du calcul (§7.2).

`Availability` (spec 008)
```json
{
  "version": 3,
  "weekly": [ { "dayOfWeek": "MONDAY", "slot": "MORNING" }, { "dayOfWeek": "MONDAY", "slot": "AFTERNOON" } ],
  "unavailabilities": [
    { "id": 12, "dateFrom": "2026-12-21", "dateTo": "2027-01-01", "slot": null, "reason": "Congés" }
  ]
}
```
`version` est celle de la fiche artisan (`ArtisanProfile.version`). `weekly` : demi-journées
travaillées chaque semaine, triées par jour puis créneau. `unavailabilities` : celles dont
`dateTo` ≥ aujourd'hui, triées par `dateFrom` ; `slot: null` = journées entières.

`Notification` (spec 009)
```json
{
  "id": 31, "type": "QUOTE_ACCEPTED", "message": "Le devis DEV-2026-0007 (INT-2026-0003) a été accepté.",
  "interventionId": 3, "quoteId": 7, "artisanId": null, "createdAt": "2026-12-09T10:12:00Z", "read": false
}
```

`Dashboard` (spec 010)
```json
{
  "weekStart": "2026-12-07", "weekEnd": "2026-12-13",
  "interventionsByStatus": { "TO_SCHEDULE": 4, "SCHEDULED": 3, "IN_PROGRESS": 2, "DONE": 2, "CANCELLED": 1 },
  "readyToSchedule": 2,
  "scheduledThisWeek": 3,
  "quotes": { "sent": 2, "accepted": 6, "refused": 1, "expired": 1, "acceptanceRate": 0.75 },
  "artisanWorkload": [
    { "artisan": { "id": 1, "name": "Atelier Martin" }, "occupiedSlots": 3, "availableSlots": 10 }
  ]
}
```

`Planning` (spec 010)
```json
{
  "weekStart": "2026-12-07",
  "days": ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13"],
  "artisans": [
    {
      "artisan": { "id": 1, "name": "Atelier Martin", "trades": ["KITCHEN"] },
      "slots": [
        { "date": "2026-12-07", "slot": "MORNING", "state": "BUSY", "intervention": { "id": 5, "reference": "INT-2026-0005" }, "heldBy": null },
        { "date": "2026-12-07", "slot": "AFTERNOON", "state": "FREE", "intervention": null, "heldBy": null }
      ]
    }
  ]
}
```
`slots` porte toujours 14 entrées par artisan (7 jours × 2 demi-journées), triées par date
puis `MORNING`, `AFTERNOON`.

`Page<T>`
```json
{ "content": [], "page": 0, "size": 20, "totalElements": 12, "totalPages": 1 }
```

## 3. Endpoints

Les rôles autorisés et le cloisonnement de chaque endpoint sont dans la matrice du §6.3.

| # | Méthode et chemin | Succès | Spec |
|---|---|---|---|
| E1 | `GET /api/v1/interventions` | `200` `Page<InterventionSummary>` | 001 |
| E2 | `GET /api/v1/interventions/{id}` | `200` `InterventionDetail` | 001 |
| E3 | `POST /api/v1/interventions/{id}/transitions` | `200` `InterventionDetail` | 001 |
| E4 | `POST /api/v1/interventions/{id}/schedule` | `200` `InterventionDetail` | 001 |
| E5 | `GET /api/v1/interventions/{id}/available-artisans` | `200` `Artisan[]` | 001 |
| E6 | `GET /api/v1/artisans` | `200` `Artisan[]` | 001 |
| E7 | `POST /api/v1/artisans` | `201` `Artisan` + en-tête `Location: /api/v1/artisans/{id}` | 001 |
| E8 | `POST /api/v1/interventions/{id}/holds` | `201` `Hold` | 002 |
| E9 | `DELETE /api/v1/interventions/{id}/holds/{holdId}` | `204` sans corps | 002 |
| E10 | `GET /api/v1/me` | `200` `Me` | 004 |
| E11 | `POST /api/v1/interventions` | `201` `InterventionDetail` + `Location` | 005 |
| E12 | `GET /api/v1/customers` | `200` `Page<Customer>` | 005 |
| E13 | `POST /api/v1/customers` | `201` `Customer` + `Location` | 005 |
| E14 | `GET /api/v1/customers/{id}` | `200` `Customer` | 005 |
| E15 | `PUT /api/v1/customers/{id}` | `200` `Customer` | 005 |
| E16 | `GET /api/v1/artisans/{id}` | `200` `ArtisanProfile` | 006 |
| E17 | `PUT /api/v1/artisans/{id}` | `200` `ArtisanProfile` | 006 |
| E18 | `PUT /api/v1/artisans/{id}/documents/{type}` | `200` `ArtisanProfile` | 006 |
| E19 | `DELETE /api/v1/artisans/{id}/documents/{type}` | `200` `ArtisanProfile` | 006 |
| E20 | `POST /api/v1/artisans/{id}/onboarding/submit` | `200` `ArtisanProfile` | 006 |
| E21 | `POST /api/v1/artisans/{id}/onboarding/approve` | `200` `ArtisanProfile` | 006 |
| E22 | `POST /api/v1/artisans/{id}/onboarding/reject` | `200` `ArtisanProfile` | 006 |
| E23 | `POST /api/v1/artisans/{id}/invitation` | `201` `Invitation` | 006 |
| E24 | `POST /api/v1/me/artisan-link` | `200` `Me` | 006 |
| E25 | `GET /api/v1/quotes` | `200` `Page<QuoteSummary>` | 007 |
| E26 | `GET /api/v1/quotes/{id}` | `200` `QuoteDetail` | 007 |
| E27 | `POST /api/v1/interventions/{id}/quotes` | `201` `QuoteDetail` + `Location` | 007 |
| E28 | `PUT /api/v1/quotes/{id}` | `200` `QuoteDetail` | 007 |
| E29 | `POST /api/v1/quotes/{id}/send` | `200` `QuoteDetail` | 007 |
| E30 | `POST /api/v1/quotes/{id}/accept` | `200` `QuoteDetail` | 007 |
| E31 | `POST /api/v1/quotes/{id}/refuse` | `200` `QuoteDetail` | 007 |
| E32 | `GET /api/v1/artisans/{id}/availability` | `200` `Availability` | 008 |
| E33 | `PUT /api/v1/artisans/{id}/availability/weekly` | `200` `Availability` | 008 |
| E34 | `POST /api/v1/artisans/{id}/unavailabilities` | `201` `Availability` | 008 |
| E35 | `DELETE /api/v1/artisans/{id}/unavailabilities/{unavailabilityId}` | `204` sans corps | 008 |
| E36 | `GET /api/v1/notifications` | `200` `Page<Notification>` | 009 |
| E37 | `GET /api/v1/notifications/unread-count` | `200` `{ "count": 3 }` | 009 |
| E38 | `POST /api/v1/notifications/{id}/read` | `204` sans corps | 009 |
| E39 | `GET /api/v1/dashboard` | `200` `Dashboard` | 010 |
| E40 | `GET /api/v1/planning` | `200` `Planning` | 010 |
| E41 | `POST /api/v1/csp-reports` | `204` sans corps | 004 |

**Ordre commun des vérifications (spec 004).** Sur tout endpoint, avant les vérifications
propres à l'endpoint : jeton absent, expiré ou invalide → `401 UNAUTHENTICATED` ; rôle non
autorisé par la matrice → `403 FORBIDDEN` ; puis corps ou paramètres invalides → `400` ; puis
ressource inconnue **ou hors du périmètre de l'appelant** → `404 NOT_FOUND` (§6.4).

### 3.1 Interventions

**E1 — liste des interventions.** Paramètres de requête, tous optionnels :

| Paramètre | Type | Défaut | Règle |
|---|---|---|---|
| `status` | `InterventionStatus` | aucun | filtre exact |
| `artisanId` | entier | aucun | filtre exact |
| `customerId` (spec 005) | entier | aucun | filtre exact |
| `q` | texte, 100 caractères au plus | aucun | contenu dans `reference` **ou** dans `customerName`, sans tenir compte de la casse ni des accents ; espaces supprimés aux bords ; vide = pas de filtre ; `%` et `_` sont des caractères ordinaires ; plus de 100 caractères → `400 VALIDATION_ERROR` (champ `q`) |
| `dateFrom` | date | aucun | `scheduledDate` ≥ `dateFrom` (borne incluse) |
| `dateTo` | date | aucun | `scheduledDate` ≤ `dateTo` (borne incluse) |
| `sort` (spec 005) | `InterventionSort` | `CREATED_DESC` | `CREATED_DESC` : `createdAt` décroissant puis `id` décroissant ; `SCHEDULED_ASC` : `scheduledDate` croissant, `MORNING` avant `AFTERNOON`, puis `id` croissant, interventions sans date en dernier |
| `page` | entier ≥ 0 | `0` | sinon `400 VALIDATION_ERROR` |
| `size` | entier de 1 à 100 | `20` | sinon `400 VALIDATION_ERROR` |

Les filtres se combinent (ET). Dès qu'une borne de date est présente, les interventions sans
`scheduledDate` sont exclues. Les bornes acceptent toute date valide, passée ou future.
`dateFrom` > `dateTo` → `400 VALIDATION_ERROR` avec une entrée `errors` sur le champ `dateTo`.
Une page au-delà de la dernière renvoie `content: []` (pas d'erreur).
**Cloisonnement** : pour un `ARTISAN`, le filtre `artisanId` est forcé à sa fiche ; pour un
`CUSTOMER`, `customerId` est forcé à la sienne ; la valeur envoyée est ignorée, sans erreur.
Hors `ADMIN` et `STORE`, les filtres `artisanId` et `customerId` sont tous deux ignorés : le
périmètre de l'appelant ne s'élargit ni ne se restreint par un filtre.
Un compte sans fiche liée reçoit une page vide.

**E2 — détail.** `404 NOT_FOUND` si l'identifiant est inconnu ou hors du périmètre de l'appelant.

**E3 — changer de statut.** Corps (les deux champs sont obligatoires) :
```json
{ "to": "IN_PROGRESS", "version": 4 }
```
`version` est celle du dernier `InterventionDetail` lu. Vérifications, **dans cet ordre** :

1. corps invalide ou champ absent → `400 VALIDATION_ERROR`
2. intervention inconnue ou hors périmètre → `404 NOT_FOUND`
3. appelant `ARTISAN` et `to` différent de `IN_PROGRESS` et de `DONE` → `403 FORBIDDEN`
4. `version` différente de la version courante → `409 STALE_VERSION`
5. `to` vaut `SCHEDULED` → `400 USE_SCHEDULE_ENDPOINT`
6. transition absente du tableau → `409 TRANSITION_NOT_ALLOWED`

**E4 — planifier.** Corps (les quatre champs sont obligatoires) :
```json
{ "scheduledDate": "2026-12-15", "slot": "MORNING", "artisanId": 1, "version": 4 }
```
Vérifications, **dans cet ordre** (la première qui échoue donne la réponse) :

1. corps invalide ou champ absent → `400 VALIDATION_ERROR`
2. intervention inconnue → `404 NOT_FOUND`
3. `version` différente de la version courante → `409 STALE_VERSION`
4. statut courant qui n'autorise pas `SCHEDULED` → `409 TRANSITION_NOT_ALLOWED`
5. (spec 007) aucun devis `ACCEPTED` pour l'intervention → `409 QUOTE_NOT_ACCEPTED`
6. `scheduledDate` avant aujourd'hui (aujourd'hui est accepté) → `400 DATE_IN_PAST`
7. `scheduledDate` après aujourd'hui + 1 an (aujourd'hui + 1 an est accepté) → `400 DATE_TOO_FAR`
8. artisan inconnu → `404 NOT_FOUND`
9. artisan non planifiable (§1) → `409 ARTISAN_INACTIVE`
10. métier de l'intervention absent des métiers de l'artisan → `409 ARTISAN_TRADE_MISMATCH`
11. (spec 008) créneau hors des disponibilités de l'artisan (§5.5) → `409 OUTSIDE_AVAILABILITY`
12. créneau occupé → `409 ARTISAN_UNAVAILABLE`
13. créneau tenu par un hold actif d'une **autre** intervention → `409 SLOT_HELD`

En cas d'erreur, rien n'est modifié. En cas de succès, le hold éventuel de l'intervention
est supprimé (consommé). Aucun hold n'est exigé pour planifier (§5.3).

**E5 — artisans disponibles.** Paramètres obligatoires `date=YYYY-MM-DD` et `slot` (`Slot`).
Renvoie les artisans planifiables (§1), dont un métier est celui de l'intervention, dont ce
créneau est dans leurs disponibilités (spec 008, §5.5), n'est ni occupé ni tenu par un hold
actif d'une autre intervention, triés par `name` croissant (liste vide possible). Le hold de
l'intervention `{id}` elle-même n'écarte pas l'artisan. Erreurs : `400 VALIDATION_ERROR`
(`date` ou `slot` absent ou mal formé), `400 DATE_IN_PAST`, `400 DATE_TOO_FAR`, `404 NOT_FOUND`.
E5 ne regarde pas le devis : seule E4 (et E8) l'exige.

**E8 — poser un hold (verrou temporaire de créneau).** Corps (les trois champs sont obligatoires) :
```json
{ "artisanId": 1, "scheduledDate": "2026-12-15", "slot": "MORNING" }
```
Mêmes vérifications que E4, dans le même ordre, **sans** l'étape 3 (pas de `version` : un
hold ne modifie pas l'intervention). Succès : `201` et un `Hold` dont `expiresAt` vaut
l'instant du serveur + la durée de vie du hold (§5.2) et `heldBy` le nom de l'appelant. Si
l'intervention avait déjà un hold, il est remplacé dans la même opération.

**E9 — libérer un hold.** `204` que le hold existe encore ou non (idempotent : déjà
libéré, expiré, consommé, ou d'une autre intervention → `204`, rien n'est supprimé à tort).
Erreurs : `404 NOT_FOUND` (intervention inconnue), `400 VALIDATION_ERROR` (`holdId` qui n'est
pas un UUID).

**E11 — créer une intervention (spec 005).** Corps (les trois champs sont obligatoires) :
```json
{ "customerId": 4, "address": "12 rue des Lilas, 69003 Lyon", "trade": "KITCHEN" }
```
Règles : `address` de 5 à 255 caractères après suppression des espaces aux bords ; `trade`
dans l'enum. Client inconnu → `404 NOT_FOUND`. L'intervention naît `TO_SCHEDULE` ; sa
`reference` (`INT-<année>-<numéro sur 4 chiffres au moins>` ; année de création, fuseau
`Europe/Paris` ; numéro tiré d'une séquence unique qui ne repart pas à 1 chaque année) est attribuée par le serveur,
unique, jamais réutilisée.

### 3.2 Artisans

**E6 — liste des artisans.** Paramètres optionnels `trade` (`Trade` : artisans qui déclarent
ce métier), `active` (`true`/`false`) et, spec 006, `onboardingStatus` (`OnboardingStatus`).
Tri par `name` croissant. Pas de pagination.

**E7 — créer (inviter) un artisan.** Corps :
```json
{ "name": "Atelier Martin", "trades": ["KITCHEN"], "phone": "0612345678", "engagementType": "SELF_EMPLOYED", "siret": "81234567600017" }
```
Règles : `name` obligatoire, de 2 à 100 caractères **après** suppression des espaces aux
bords (c'est la valeur sans ces espaces qui est enregistrée) ; `phone` obligatoire, au format
français à 10 chiffres sans séparateur : `^0[1-9][0-9]{8}$`. Jusqu'à la spec 006 : `trade`
(obligatoire) à la place de `trades`, sans `engagementType` ni `siret`, et l'artisan créé est
planifiable. Spec 006 :

- `trades` : 1 à 4 valeurs de `Trade`, sans doublon ;
- `engagementType` obligatoire ;
- `siret` : **obligatoire** si `SELF_EMPLOYED`, **interdit** (absent ou `null`) si `EMPLOYEE` ;
  exactement 14 chiffres, sans espace, clé de Luhn valide (§6.6) ; erreur sur le champ `siret` ;
- SIRET déjà porté par un autre artisan → `409 SIRET_ALREADY_USED` ;
- l'artisan créé a `active: true` et `onboardingStatus: "INVITED"` : il n'est pas planifiable
  tant que son onboarding n'est pas `ACTIVE` (§6.5).

Erreur : `400 VALIDATION_ERROR`, une entrée `errors` par champ fautif.

**E16 — fiche d'un artisan (spec 006).** `404 NOT_FOUND` si inconnu ou hors périmètre.

**E17 — modifier la fiche (spec 006).** Corps : les champs de E7, plus `version` (obligatoire) :
```json
{ "name": "Atelier Martin", "trades": ["KITCHEN", "BATHROOM"], "phone": "0612345678", "engagementType": "SELF_EMPLOYED", "siret": "81234567600017", "version": 3 }
```
Mêmes règles que E7. Vérifications après la validation et le `404` : `409 STALE_VERSION` ;
appelant `ARTISAN` et `onboardingStatus` autre que `INVITED`, `DOCUMENTS_PENDING` ou `REJECTED`
→ `409 ONBOARDING_TRANSITION_NOT_ALLOWED` (`ADMIN` et `STORE` modifient dans tout état) ;
`409 SIRET_ALREADY_USED`. (Spec 008) retirer un métier ne déplanifie rien.

**E18 — déclarer une pièce (spec 006).** `{type}` est un `DocumentType`. Corps :
```json
{ "reference": "AXA-2026-778899", "expiresOn": "2027-06-30", "version": 3 }
```
Une pièce par type et par artisan : E18 crée ou remplace. `reference` : 1 à 100 caractères
après suppression des espaces aux bords. `expiresOn` : **obligatoire** et strictement après
aujourd'hui pour `DECENNIAL_INSURANCE` et `PROFESSIONAL_LIABILITY` ; optionnel sinon. Aucune
pièce n'est téléversée : le contrat ne porte que ces métadonnées (§6.5). Erreurs :
`400 VALIDATION_ERROR`, `404`, `409 STALE_VERSION`, `409 ONBOARDING_TRANSITION_NOT_ALLOWED`
(état autre que `INVITED`, `DOCUMENTS_PENDING`, `REJECTED`, quel que soit le rôle).

**E19 — retirer une pièce (spec 006).** Paramètre de requête obligatoire `version`. Mêmes
erreurs que E18 ; pièce absente → `200`, rien ne change (idempotent).

**E20, E21, E22 — soumettre, valider, refuser l'onboarding (spec 006).** Corps :
```json
{ "version": 3 }
```
et pour E22 seulement, en plus : `"reason": "Attestation d'assurance expirée."` (obligatoire,
10 à 500 caractères après suppression des espaces aux bords). Vérifications, dans cet ordre :
`400 VALIDATION_ERROR` → `404` → `409 STALE_VERSION` → transition absente du tableau du §6.5
→ `409 ONBOARDING_TRANSITION_NOT_ALLOWED` → (E20 et E21) `missingRequirements` non vide →
`409 ONBOARDING_INCOMPLETE`.

**E23 — générer une invitation (spec 006).** Sans corps. Renvoie un code à usage unique,
valable 7 jours (réglage du serveur), affiché **une seule fois** ; un nouvel appel invalide
le précédent. `409 ACCOUNT_ALREADY_LINKED` si la fiche a déjà un compte lié. Réponse `201`
sans en-tête `Location` (le code n'est pas une ressource consultable). Le code porte 120 bits
d'entropie ; seule son empreinte SHA-256 est stockée ; il n'est jamais journalisé.

**E24 — lier mon compte à ma fiche (spec 006).** Corps : `{ "invitationCode": "…" }`.
Lie le compte de l'appelant (rôle `ARTISAN`) à la fiche de l'invitation ; si la fiche était
`INVITED`, elle passe `DOCUMENTS_PENDING`. Erreurs : code inconnu, expiré ou déjà utilisé →
`400 INVITATION_INVALID` (une seule réponse pour les trois cas) ; compte de l'appelant déjà
lié à une fiche → `409 ACCOUNT_ALREADY_LINKED`. Ordre : le code est vérifié d'abord, puis le
compte ; sur un `409`, rien n'est consommé et le code reste valable. Protection contre la force
brute : entropie du code, réponse unique pour tout code non valable, usage unique, expiration,
et limitation de débit des écritures (§6.7).

### 3.3 Clients (spec 005)

**E12 — liste des clients.** Paramètres optionnels `q` (100 caractères au plus ; contenu dans
`name` ou `email`, mêmes règles que le `q` de E1), `page`, `size` (comme E1). Tri par `name`
croissant puis `id`.

**E13, E15 — créer, modifier un client.** Corps (les quatre champs sont obligatoires) :
```json
{ "name": "Mme Durand", "email": "durand@example.org", "phone": "0611223344", "address": "12 rue des Lilas, 69003 Lyon" }
```
Règles : `name` de 2 à 120 caractères et `address` de 5 à 255, après suppression des espaces
aux bords ; `email` au format d'adresse, 254 caractères au plus, enregistré en minuscules ;
`phone` : `^0[1-9][0-9]{8}$`. `email` déjà porté par un autre client (sans tenir compte de la
casse) → `409 EMAIL_ALREADY_USED`. E15 remplace les quatre champs ; `404` si inconnu.

**E14 — fiche d'un client.** `404 NOT_FOUND` si inconnu.

### 3.4 Devis (spec 007)

Règles de calcul et cycle de vie : §7.

**E25 — liste des devis.** Paramètres optionnels `status` (`QuoteStatus`, statut **effectif**,
§7.1), `interventionId`, `page`, `size` (comme E1). Tri : `createdAt` décroissant puis `id`
décroissant. Un `CUSTOMER` ne reçoit que les devis non `DRAFT` de ses interventions.

**E26 — détail d'un devis.** `404 NOT_FOUND` si inconnu ou hors périmètre (un devis `DRAFT`
est hors périmètre d'un `CUSTOMER`).

**E27 — créer un devis.** Corps :
```json
{ "lines": [ { "description": "Pose de cuisine", "quantity": 1, "unitPriceExclTaxCents": 120000, "vatRate": "VAT_10" } ] }
```
Règles : `lines` de 1 à 50 lignes ; `description` de 1 à 200 caractères après suppression des
espaces aux bords ; `quantity` de 0,01 à 9999,99 avec 2 décimales au plus ;
`unitPriceExclTaxCents` entier de 0 à 10 000 000 ; `vatRate` dans l'enum. Erreurs de
validation : `field` vaut `lines` ou `lines[<index>].<champ>`. Vérifications ensuite :
intervention inconnue → `404` ; statut de l'intervention autre que `TO_SCHEDULE` →
`409 INTERVENTION_NOT_QUOTABLE` ; intervention qui a déjà un devis `ACCEPTED` →
`409 QUOTE_ALREADY_ACCEPTED`. Le devis naît `DRAFT` ; son `number` (`DEV-<année>-<numéro sur
4 chiffres au moins>`) est attribué par le serveur, unique, jamais réutilisé.

**E28 — modifier un devis.** Corps : `{ "lines": [ … ], "version": 2 }` ; `lines` remplace
toutes les lignes (mêmes règles que E27). Vérifications : `400` → `404` → `409 STALE_VERSION`
→ statut effectif autre que `DRAFT` → `409 QUOTE_NOT_EDITABLE`.

**E29 — envoyer.** Corps : `{ "version": 2 }`. Vérifications : `400` → `404` →
`409 STALE_VERSION` → statut autre que `DRAFT` → `409 QUOTE_NOT_EDITABLE`. Succès : `SENT`,
`sentAt` = maintenant, `validUntil` = aujourd'hui + durée de validité (réglage du serveur,
30 jours par défaut).

**E30, E31 — accepter, refuser.** Corps : `{ "version": 3 }`. Vérifications, dans cet ordre :
`400` → `404` → `409 STALE_VERSION` → statut effectif `EXPIRED` → `409 QUOTE_EXPIRED` →
statut autre que `SENT`, ou intervention `CANCELLED` → `409 QUOTE_NOT_DECIDABLE` → (E30) l'intervention a déjà un devis
`ACCEPTED` → `409 QUOTE_ALREADY_ACCEPTED`. Succès : `ACCEPTED` ou `REFUSED`, `decidedAt` =
maintenant. Une décision est définitive.

### 3.5 Disponibilités (spec 008)

Règles : §5.5.

**E32 — disponibilités d'un artisan.** `404` si inconnu ou hors périmètre.

**E33 — remplacer le modèle hebdomadaire.** Corps :
```json
{ "weekly": [ { "dayOfWeek": "MONDAY", "slot": "MORNING" } ], "version": 3 }
```
`weekly` : 0 à 14 entrées, sans doublon (doublon → `400 VALIDATION_ERROR`, champ `weekly`) ;
il remplace tout le modèle. Vérifications : `400` → `404` → `409 STALE_VERSION` → un
rendez-vous à venir (date ≥ aujourd'hui, `SCHEDULED` ou `IN_PROGRESS`) tombe sur une
demi-journée retirée → `409 UNAVAILABILITY_CONFLICT`.

**E34 — poser une indisponibilité.** Corps :
```json
{ "dateFrom": "2026-12-21", "dateTo": "2027-01-01", "slot": null, "reason": "Congés" }
```
`dateFrom` et `dateTo` obligatoires, d'aujourd'hui à aujourd'hui + 1 an, `dateFrom` ≤ `dateTo`
(erreur sur `dateTo`) ; `slot` : `null` (journées entières) ou un `Slot` (cette demi-journée
de chaque jour) ; `reason` optionnel, 200 caractères au plus. Vérifications : `400`
(`VALIDATION_ERROR`, `DATE_IN_PAST`, `DATE_TOO_FAR` : ils visent la période, §4) → `404` → un
rendez-vous `SCHEDULED` ou `IN_PROGRESS` de l'artisan tombe dans la période →
`409 UNAVAILABILITY_CONFLICT` → plus de 50 indisponibilités non terminées →
`409 UNAVAILABILITY_LIMIT_REACHED`. **Personne ne peut forcer** : ni l'artisan, ni `STORE`, ni
`ADMIN` (§5.5). Deux indisponibilités peuvent se chevaucher. Succès : `201` sans en-tête
`Location`. E34 et E35 ne prennent pas de `version` et ne la changent pas ; seul E33 la vérifie
et l'incrémente. Le `detail` du `409` donne le nombre total de rendez-vous en conflit, même
au-delà des 20 listés dans `conflicts`.

**E35 — retirer une indisponibilité.** `204` qu'elle existe encore ou non (idempotent) ;
`404` si l'artisan est inconnu ou hors périmètre.

### 3.6 Notifications (spec 009)

**E36 — mes notifications.** Paramètres optionnels `unreadOnly` (`true`/`false`, défaut
`false` ; toute autre valeur → `400 VALIDATION_ERROR` sur `unreadOnly`), `page`, `size` (comme E1).
Tri : `createdAt` décroissant puis `id` décroissant. `createdAt` d'une notification est
l'`occurredAt` de l'événement qui l'a produite.
L'appelant ne reçoit que les notifications qui lui sont destinées (§8.4).

**E37 — nombre de non lues.** Même périmètre que E36.

**E38 — marquer comme lue.** Idempotent (`204` si déjà lue). `404` si inconnue ou destinée
à un autre.

### 3.7 Pilotage (spec 010)

**E39 — tableau de bord.** Sans paramètre. Tous les indicateurs sont calculés par le serveur :

- `weekStart`, `weekEnd` : lundi et dimanche de la semaine d'aujourd'hui ;
- `interventionsByStatus` : nombre d'interventions par statut, les cinq clés toujours présentes ;
- `readyToSchedule` : interventions `TO_SCHEDULE` qui ont un devis `ACCEPTED` ;
- `scheduledThisWeek` : interventions `SCHEDULED` ou `IN_PROGRESS` dont `scheduledDate` est
  dans la semaine ;
- `quotes` : nombre de devis par statut effectif (hors `DRAFT`) ; `acceptanceRate` =
  `accepted / (accepted + refused + expired)`, arrondi à 2 décimales (demi vers le haut),
  `null` si le dénominateur vaut 0 ;
- `artisanWorkload` : un élément par artisan planifiable, trié par `name` ; `occupiedSlots` =
  créneaux occupés de la semaine ; `availableSlots` = demi-journées de la semaine dans ses
  disponibilités (§5.5), créneaux occupés compris.

**E40 — planning de la semaine.** Paramètres optionnels `weekStart` (date ; défaut : lundi de
la semaine d'aujourd'hui ; doit être un lundi, entre aujourd'hui − 1 an et aujourd'hui + 1 an,
sinon `400 VALIDATION_ERROR` sur `weekStart`) et `trade` (`Trade`). Artisans planifiables,
triés par `name`. État de chaque demi-journée, **premier cas vrai** :

1. `BUSY` : créneau occupé ; `intervention` renseignée ;
2. `OFF` : hors des disponibilités de l'artisan (§5.5) ;
3. `HELD` : tenu par un hold actif ; `heldBy` renseigné pour `STORE` et `ADMIN`, toujours `null`
   pour un `ARTISAN` (il n'a pas à connaître le collaborateur du magasin) ;
4. `FREE` : sinon.

Un `ARTISAN` ne reçoit que sa propre ligne (même s'il n'est pas planifiable), `trade`
ignoré (comme tout paramètre non déclaré) ; un `trade` hors de la liste reste un `400` (la validation précède le
périmètre). Un rendez-vous tombé hors des disponibilités reste `BUSY` (règle 1). Le tableau de
bord de l'intervenant est sa ligne de E40 : E39 reste réservé au staff.

## 4. Erreurs (RFC 9457)

Toute réponse d'erreur, **`401` et `403` compris**, a le type de contenu
`application/problem+json` et ce corps :
```json
{
  "type": "about:blank",
  "title": "Conflict",
  "status": 409,
  "detail": "L'artisan Atelier Martin a déjà une intervention le 2026-12-15 (matin).",
  "instance": "/api/v1/interventions/3/schedule",
  "code": "ARTISAN_UNAVAILABLE"
}
```
`detail` est une phrase en français, affichable telle quelle. `code` est stable et
contractuel ; le texte de `detail` ne l'est pas. Pour `VALIDATION_ERROR` seulement, un
champ `errors` s'ajoute :
```json
{
  "type": "about:blank",
  "title": "Bad Request",
  "status": 400,
  "detail": "La requête est invalide.",
  "instance": "/api/v1/artisans",
  "code": "VALIDATION_ERROR",
  "errors": [ { "field": "phone", "message": "Le téléphone doit comporter 10 chiffres." } ]
}
```
`errors` porte **une entrée par champ fautif** ; `field` est le nom du champ JSON ou du
paramètre de requête (`name`, `phone`, `scheduledDate`, `slot`, `version`, `q`, `dateTo`,
`size`, `siret`, `lines[0].quantity`…). `errors` peut être vide quand l'erreur ne vise aucun
champ précis (JSON illisible). `DATE_IN_PAST` et `DATE_TOO_FAR` n'ont pas de champ `errors` :
ils visent toujours le champ date de la requête (`scheduledDate` pour E4 et E8, `date` pour
E5, la période `dateFrom`–`dateTo` pour E34 : `DATE_IN_PAST` si `dateFrom` est passée,
`DATE_TOO_FAR` si `dateFrom` ou `dateTo` dépasse aujourd'hui + 1 an).

Pour `UNAVAILABILITY_CONFLICT` seulement (spec 008), un champ `conflicts` s'ajoute : les
rendez-vous qui empêchent l'opération, triés par date, créneau puis `interventionId`, 20 au plus :
```json
"conflicts": [ { "interventionId": 5, "reference": "INT-2026-0005", "scheduledDate": "2026-12-22", "slot": "MORNING" } ]
```

Une réponse `401` porte aussi l'en-tête `WWW-Authenticate: Bearer`. Le `detail` d'un `401`
ou d'un `403` est générique : il ne dit ni pourquoi le jeton est refusé, ni quel rôle manque.

| `code` | Statut | Cas | Spec |
|---|---|---|---|
| `VALIDATION_ERROR` | 400 | champ invalide ou absent, paramètre mal typé, valeur d'enum inconnue, JSON illisible, `dateFrom` > `dateTo` | 001 |
| `DATE_IN_PAST` | 400 | date antérieure à aujourd'hui | 001 |
| `DATE_TOO_FAR` | 400 | date postérieure à aujourd'hui + 1 an | 002 |
| `USE_SCHEDULE_ENDPOINT` | 400 | `to: "SCHEDULED"` envoyé à E3 | 001 |
| `INVITATION_INVALID` | 400 | code d'invitation inconnu, expiré ou déjà utilisé | 006 |
| `UNAUTHENTICATED` | 401 | jeton absent, expiré, mal signé, d'un autre émetteur ou d'une autre audience | 004 |
| `FORBIDDEN` | 403 | rôle non autorisé pour l'endpoint, ou action réservée à un autre rôle (E3, étape 3) | 004 |
| `NOT_FOUND` | 404 | ressource inconnue **ou hors du périmètre de l'appelant**, route inconnue | 001 |
| `RATE_LIMITED` | 429 | trop de requêtes depuis la même adresse (§6.7) ; en-tête `Retry-After` ; produit par nginx, jamais par l'API | 004 |
| `TRANSITION_NOT_ALLOWED` | 409 | transition absente du tableau des transitions | 001 |
| `ARTISAN_INACTIVE` | 409 | artisan non planifiable : inactif, ou onboarding pas `ACTIVE` | 001 |
| `ARTISAN_TRADE_MISMATCH` | 409 | métier de l'intervention non déclaré par l'artisan | 001 |
| `ARTISAN_UNAVAILABLE` | 409 | créneau (artisan, date, demi-journée) déjà occupé | 001 |
| `STALE_VERSION` | 409 | `version` envoyée différente de la version courante, ou modification concurrente de la même ressource (intervention, fiche artisan, devis) | 002 |
| `SLOT_HELD` | 409 | créneau tenu par un hold actif d'une autre intervention (`detail` nomme le détenteur) | 002 |
| `EMAIL_ALREADY_USED` | 409 | e-mail déjà porté par un autre client | 005 |
| `SIRET_ALREADY_USED` | 409 | SIRET déjà porté par un autre artisan | 006 |
| `ONBOARDING_TRANSITION_NOT_ALLOWED` | 409 | action d'onboarding ou modification impossible dans l'état courant | 006 |
| `ONBOARDING_INCOMPLETE` | 409 | soumission ou validation alors qu'il manque une exigence (`detail` les énumère) | 006 |
| `ACCOUNT_ALREADY_LINKED` | 409 | compte déjà lié à une fiche, ou fiche déjà liée à un compte | 006 |
| `INTERVENTION_NOT_QUOTABLE` | 409 | devis créé sur une intervention qui n'est pas `TO_SCHEDULE` | 007 |
| `QUOTE_ALREADY_ACCEPTED` | 409 | l'intervention a déjà un devis accepté | 007 |
| `QUOTE_NOT_EDITABLE` | 409 | modification ou envoi d'un devis qui n'est pas `DRAFT` | 007 |
| `QUOTE_NOT_DECIDABLE` | 409 | acceptation ou refus d'un devis qui n'est pas `SENT`, ou dont l'intervention est `CANCELLED` | 007 |
| `QUOTE_EXPIRED` | 409 | acceptation ou refus d'un devis dont la date de validité est dépassée | 007 |
| `QUOTE_NOT_ACCEPTED` | 409 | planification ou hold sans devis accepté | 007 |
| `OUTSIDE_AVAILABILITY` | 409 | créneau hors des disponibilités de l'artisan | 008 |
| `UNAVAILABILITY_CONFLICT` | 409 | indisponibilité ou retrait de disponibilité sur un créneau déjà réservé | 008 |
| `UNAVAILABILITY_LIMIT_REACHED` | 409 | E34 : l'artisan a déjà 50 indisponibilités non terminées (`dateTo` ≥ aujourd'hui) | 008 |
| `INTERNAL_ERROR` | 500 | toute erreur non prévue (aucun détail technique dans `detail`) | 001 |

## 5. Réservations et concurrence

### 5.1 Version (verrouillage optimiste)

- E2 renvoie `version`. E3 et E4 la renvoient au serveur ; toute réponse `200` de E3 ou E4
  porte la nouvelle version.
- Version différente → `409 STALE_VERSION`, rien n'est modifié. Le client relit E2 avant de
  réessayer ; il ne réessaie jamais seul.
- Deux requêtes E3 ou E4 simultanées sur la même intervention avec la même version :
  exactement une réussit, l'autre reçoit `409 STALE_VERSION`.
- Poser ou libérer un hold ne change pas `version`.
- Le même mécanisme vaut pour la fiche artisan (E16 à E22, E32 et E33 : `ArtisanProfile.version`
  et `Availability.version` sont la même valeur) et pour le devis (E26, E28 à E31).

### 5.2 Hold (verrou temporaire de créneau)

- Un hold lie une intervention à un créneau (artisan, date, demi-journée) jusqu'à `expiresAt`.
  Il est **actif** tant que `expiresAt` est dans le futur (horloge du serveur) ; un hold expiré
  n'a plus aucun effet, qu'il ait été purgé ou non.
- Durée de vie : réglage du serveur, 5 minutes par défaut. Le client lit `expiresAt`, il ne
  suppose jamais la durée.
- Au plus **un hold par intervention** : E8 remplace le précédent. Reposer le même créneau le
  renouvelle (nouveau `holdId`, nouvel `expiresAt`).
- Au plus **un hold actif par créneau**.
- Effet d'un hold actif sur les **autres** interventions : E4 et E8 sur ce créneau →
  `409 SLOT_HELD` ; E5 n'y propose plus l'artisan. Il n'a aucun effet sur l'intervention qui le
  détient.
- (Spec 004) Un hold porte l'identité de celui qui l'a posé (`heldBy`). Il reste attaché à
  l'intervention : un autre collaborateur qui pose un hold pour la **même** intervention le
  remplace, et E9 reste idempotent quel que soit l'appelant.

### 5.3 Politique de déblocage

Un créneau tenu par un hold se libère de trois façons :

1. **expiration** : sans aucune action, à `expiresAt` ;
2. **abandon** : E9 ;
3. **consommation** : E4 réussie pour l'intervention qui le détient.

Hold expiré pendant la saisie : E4 reste acceptée si le créneau est toujours libre ; sinon
`409 ARTISAN_UNAVAILABLE` (créneau occupé entre-temps) ou `409 SLOT_HELD` (tenu par un autre).
Un hold n'est jamais exigé pour planifier.

### 5.4 Garantie

Deux planifications simultanées du même créneau par deux interventions : exactement une
`200`, l'autre `409`. Deux E8 simultanés sur le même créneau par deux interventions :
exactement un `201`, l'autre `409 SLOT_HELD`. La garantie de non-sur-réservation est portée
par la base (index unique) ; le hold est une courtoisie entre collaborateurs, pas une garantie.

### 5.5 Disponibilités (spec 008)

- Un créneau (artisan, date, demi-journée) est **dans les disponibilités** de l'artisan quand
  le modèle hebdomadaire porte (jour de la semaine de la date, demi-journée) **et** qu'aucune
  indisponibilité ne le couvre (`dateFrom` ≤ date ≤ `dateTo`, et `slot` nul ou égal).
- Un artisan créé reçoit le modèle par défaut : lundi à vendredi, matin et après-midi.
- **Invariant** : aucun rendez-vous `SCHEDULED` ou `IN_PROGRESS` à venir n'est hors des
  disponibilités de son artisan. Il est tenu dans les deux sens : E4 et E8 refusent un créneau
  hors disponibilités (`409 OUTSIDE_AVAILABILITY`) ; E33 et E34 refusent de retirer une
  disponibilité sous un rendez-vous (`409 UNAVAILABILITY_CONFLICT`, avec `conflicts`).
- **Pas de passage en force.** Pour libérer la période, le magasin déplanifie ou replanifie
  d'abord les rendez-vous listés dans `conflicts` (E3, E4), puis repose l'indisponibilité : le
  client et l'artisan sont ainsi prévenus par les voies normales (§8), et aucun rendez-vous
  ne reste attaché à un artisan absent.
- Un hold actif n'empêche pas de poser une indisponibilité : la planification qui suivrait
  recevra `409 OUTSIDE_AVAILABILITY`.
- **Garantie sous concurrence** : une planification (E4) et un retrait de disponibilité (E33,
  E34) simultanés sur le même artisan ne peuvent pas réussir tous les deux si le rendez-vous
  tombe dans la période retirée : exactement un réussit, l'autre reçoit son `409`.

## 6. Sécurité (spec 004)

### 6.1 Authentification

- Fournisseur d'identité : Keycloak, realm `posepilot`, protocole OpenID Connect.
- Le front est un client **public** (`posepilot-front`) : flux Authorization Code **avec
  PKCE (S256)**, sans secret. Le mot de passe n'est saisi que sur la page de Keycloak.
- L'API est un **resource server** : elle n'accepte que des jetons d'accès JWT signés par le
  realm, d'émetteur (`iss`) attendu, non expirés, dont l'audience (`aud`) contient
  `posepilot-api`. Tout autre cas → `401 UNAUTHENTICATED`. L'API ne crée ni session ni cookie.
- Durée de vie du jeton d'accès : 5 minutes (réglage du realm) ; le front le renouvelle par
  jeton de rafraîchissement.

### 6.2 Rôles

Les rôles sont des **rôles de realm** Keycloak, lus par l'API dans la revendication
`realm_access.roles` du jeton. Seules les quatre valeurs de `Role` comptent ; toute autre est
ignorée. Un jeton sans aucun de ces rôles est authentifié mais n'a accès qu'à E10.

| Rôle | Qui |
|---|---|
| `ADMIN` | administrateur : tout ce que fait `STORE`, plus rien de moins |
| `STORE` | collaborateur du magasin |
| `ARTISAN` | intervenant (employé ou auto-entrepreneur) |
| `CUSTOMER` | client |

**Les droits sont décidés par l'API, à chaque requête, à partir du jeton.** Le front affiche
ou masque selon `Me.roles`, `allowedTransitions`, `allowedActions` et `schedulable` ; il ne
décide d'aucun droit et ne décode pas le jeton pour le faire.

### 6.3 Matrice endpoint × rôle

✔ : autorisé sur toutes les ressources. « soi » : autorisé sur ses propres ressources
seulement (§6.4), `404` sur celles d'un autre. ✖ : `403 FORBIDDEN`.

| Endpoint | `ADMIN` | `STORE` | `ARTISAN` | `CUSTOMER` | Spec |
|---|---|---|---|---|---|
| E1 liste des interventions | ✔ | ✔ | soi | soi (✖ avant la spec 005) | 004 |
| E2 détail d'une intervention | ✔ | ✔ | soi | soi (✖ avant la spec 005) | 004 |
| E3 transition | ✔ | ✔ | soi, vers `IN_PROGRESS` ou `DONE` | ✖ | 004 |
| E4 planifier | ✔ | ✔ | ✖ | ✖ | 004 |
| E5 artisans disponibles | ✔ | ✔ | ✖ | ✖ | 004 |
| E6 liste des artisans | ✔ | ✔ | ✖ | ✖ | 004 |
| E7 créer un artisan | ✔ | ✔ | ✖ | ✖ | 004 |
| E8, E9 holds | ✔ | ✔ | ✖ | ✖ | 004 |
| E10 moi | ✔ | ✔ | ✔ | ✔ | 004 |
| E11 créer une intervention | ✔ | ✔ | ✖ | ✖ | 005 |
| E12 à E15 clients | ✔ | ✔ | ✖ | ✖ | 005 |
| E16 fiche artisan | ✔ | ✔ | soi | ✖ | 006 |
| E17 modifier la fiche | ✔ | ✔ | soi | ✖ | 006 |
| E18, E19 pièces | ✔ | ✔ | soi | ✖ | 006 |
| E20 soumettre l'onboarding | ✔ | ✔ | soi | ✖ | 006 |
| E21, E22 valider, refuser | ✔ | ✔ | ✖ | ✖ | 006 |
| E23 générer une invitation | ✔ | ✔ | ✖ | ✖ | 006 |
| E24 lier mon compte | ✖ | ✖ | ✔ | ✖ | 006 |
| E25, E26 lire les devis | ✔ | ✔ | ✖ | soi, hors `DRAFT` | 007 |
| E27, E28, E29 créer, modifier, envoyer | ✔ | ✔ | ✖ | ✖ | 007 |
| E30, E31 accepter, refuser | ✔ | ✔ | ✖ | soi | 007 |
| E32 lire les disponibilités | ✔ | ✔ | soi | ✖ | 008 |
| E33, E34, E35 modifier les disponibilités | ✔ | ✔ | soi | ✖ | 008 |
| E36, E37, E38 notifications | ✔ | ✔ | soi | soi | 009 |
| E39 tableau de bord | ✔ | ✔ | ✖ | ✖ | 010 |
| E40 planning | ✔ | ✔ | soi (sa ligne) | ✖ | 010 |
| E41 rapport de violation CSP | public, sans jeton (§6.8) | public | public | public | 004 |

Un compte qui porte plusieurs rôles reçoit l'union des droits ; son périmètre est le plus
large de ceux de ses rôles. `ADMIN` et `STORE` ont aujourd'hui les mêmes droits sur l'API :
la distinction sert à l'affichage et aux évolutions (un seul magasin dans cette version).
`STORE` et `ADMIN` enregistrent l'accord ou le refus d'un client recueilli en magasin (E30,
E31) : un client sans compte ne bloque pas la planification.

### 6.4 Cloisonnement

- **Lien compte ↔ fiche** : la fiche artisan ou client porte l'identifiant du compte (`sub`
  du jeton). Le lien est tenu par l'API, dans sa base ; il ne voyage pas dans le jeton. Un
  compte est lié à une fiche artisan au plus et à une fiche client au plus.
- « Ses ressources » pour un `ARTISAN` : sa fiche, ses pièces, ses disponibilités, les
  interventions dont il est l'artisan **actuel**, sa ligne de planning, ses notifications.
- « Ses ressources » pour un `CUSTOMER` (spec 005) : les interventions dont il est le client,
  leurs devis non `DRAFT`, ses notifications.
- **`404` plutôt que `403` pour la ressource d'un autre** : la réponse est la même que pour
  une ressource inexistante, octet pour octet hormis `instance`. Les identifiants sont des
  entiers consécutifs : un `403` révélerait quels numéros existent. Le `403` est réservé au
  rôle (la matrice est publique : il ne révèle rien).
- Une liste ne contient jamais la ressource d'un autre ; un filtre ne permet pas d'élargir
  son périmètre.
- Un compte sans fiche liée n'a aucune ressource : listes vides, `404` ailleurs.

- **IDOR** : le périmètre est appliqué **dans la requête** (clause sur le `sub` de l'appelant),
  jamais par un contrôle après lecture. Tout endpoint qui prend un identifiant de ressource a un
  test par rôle limité qui vise la ressource d'un autre et attend `404`. Un identifiant envoyé
  dans le corps (`artisanId`, `customerId`, `interventionId`…) est contrôlé comme celui du chemin.
  L'ordre du §3 s'applique : un rôle que la matrice refuse reçoit `403` avant tout contrôle de
  périmètre ; le `404` de périmètre ne concerne que les endpoints où la matrice dit « soi ».

### 6.5 Onboarding d'un intervenant (spec 006)

| Depuis | Vers | Par | Déclencheur |
|---|---|---|---|
| (création) | `INVITED` | `ADMIN`, `STORE` | E7 |
| `INVITED` | `DOCUMENTS_PENDING` | `ARTISAN` | E24 (compte lié) |
| `INVITED`, `DOCUMENTS_PENDING`, `REJECTED` | `UNDER_REVIEW` | `ARTISAN` (soi), `ADMIN`, `STORE` | E20 |
| `UNDER_REVIEW` | `ACTIVE` | `ADMIN`, `STORE` | E21 |
| `UNDER_REVIEW` | `REJECTED` | `ADMIN`, `STORE` | E22 (motif obligatoire) |

`ACTIVE` est terminal. `rejectionReason` porte le motif tant que la fiche est `REJECTED` ; il
revient à `null` à la soumission suivante. La fiche et les pièces ne se modifient qu'en
`INVITED`, `DOCUMENTS_PENDING` ou `REJECTED` (E17 : sauf `ADMIN` et `STORE`, dans tout état).

Exigences (`missingRequirements`), vérifiées à E20 **et** à E21 :

| `Requirement` | Type d'engagement | Satisfaite quand |
|---|---|---|
| `TRADES` | les deux | au moins un métier déclaré |
| `SIRET` | `SELF_EMPLOYED` | `siret` renseigné |
| `INSURANCE` | `SELF_EMPLOYED` | une pièce `DECENNIAL_INSURANCE` ou `PROFESSIONAL_LIABILITY` dont `expiresOn` est après aujourd'hui |
| `COMPANY_REGISTRATION` | `SELF_EMPLOYED` | une pièce `KBIS` ou `INSEE_NOTICE` |
| `EMPLOYMENT_CONTRACT` | `EMPLOYEE` | une pièce `EMPLOYMENT_CONTRACT` |

**Pièces : métadonnées seulement.** L'API n'enregistre que le type, la référence et la date
d'expiration déclarés ; le document lui-même est présenté au magasin, qui le contrôle avant
E21. Aucun fichier n'est téléversé ni stocké dans cette version.

**Compte.** Le compte Keycloak d'un intervenant (rôle `ARTISAN`) est créé par un
administrateur dans Keycloak. L'intervenant lie ensuite lui-même son compte à sa fiche avec
le code d'invitation remis par le magasin (E23, E24) : le code prouve que ce compte est bien
celui de la personne invitée. L'API ne crée aucun compte et ne détient aucun identifiant
d'administration de Keycloak.

### 6.6 SIRET (spec 006)

14 chiffres. Clé de Luhn : en partant de la droite, un chiffre sur deux (le 2ᵉ, le 4ᵉ…) est
doublé, et 9 lui est retiré s'il dépasse 9 ; la somme des 14 valeurs est un multiple de 10.
Exemples valides : `81234567600017`, `79865432300012`. Exemple invalide : `81234567600018`.

### 6.7 Limitation de débit (spec 004)

Appliquée par nginx, seule entrée publique (l'API n'écoute que sur `127.0.0.1`), par adresse IP :

| Zone | Requêtes visées | Débit | Rafale |
|---|---|---|---|
| `api_read` | `GET` sous `/api/` | 20 par seconde | 40 |
| `api_write` | `POST`, `PUT`, `PATCH`, `DELETE` sous `/api/` | 5 par seconde | 10 |

Au-delà : `429 RATE_LIMITED`, corps `application/problem+json` conforme au §4, en-tête
`Retry-After: 1`. Keycloak protège la connexion par sa détection de force brute (compte
bloqué temporairement après 5 échecs). Le front affiche le `detail` et ne relance pas
automatiquement une requête refusée en `429`.

### 6.8 Journalisation de sécurité (spec 004)

L'API écrit un événement de sécurité structuré (JSON, une ligne, logger `SECURITY`) pour :
`401`, `403`, `404` sur une ressource hors périmètre (distingué de l'inexistant dans le journal
seulement, jamais dans la réponse), `409 STALE_VERSION`, liaison de compte (spec 006) et rapport
de violation CSP. Champs : `event`, `timestamp`, `sub` (absent si pas de jeton), `method`,
`path`, `status`, `code`, `correlationId` (en-tête `X-Request-Id` posé par nginx, sinon généré).
Valeurs de `event` : `UNAUTHENTICATED`, `FORBIDDEN`, `OUT_OF_SCOPE` (le `404` hors périmètre),
`STALE_VERSION`, `ACCOUNT_LINKED` (spec 006), `CSP_VIOLATION`.
**Jamais** : jeton, en-tête `Authorization`, corps de requête, mot de passe, donnée personnelle
du client (nom, e-mail, téléphone, adresse). Les valeurs journalisées sont nettoyées des retours
à la ligne (injection de journal).

**E41 — rapport de violation CSP.** Destination de la directive `report-uri` de la CSP du
front. Public (le navigateur l'envoie sans jeton), types acceptés `application/csp-report` et
`application/reports+json`, corps de 8 Kio au plus (au-delà : `413`, `code` `VALIDATION_ERROR`), limité par la zone
`api_write` (§6.7). Réponse `204`, même pour un rapport mal formé (rien à renvoyer au
navigateur) ; le rapport est journalisé en événement `CSP_VIOLATION` avec `blocked-uri`,
`violated-directive` et `document-uri` tronqués à 200 caractères.

## 7. Devis (spec 007)

### 7.1 Cycle de vie

| Depuis | Vers | Par |
|---|---|---|
| (création) | `DRAFT` | E27 |
| `DRAFT` | `SENT` | E29 |
| `SENT` | `ACCEPTED` | E30 |
| `SENT` | `REFUSED` | E31 |
| `SENT` | `EXPIRED` | le temps : `validUntil` < aujourd'hui |

- Seul un devis `DRAFT` est modifiable (E28). `ACCEPTED`, `REFUSED` et `EXPIRED` sont terminaux.
- **Statut effectif** : un devis `SENT` dont `validUntil` est avant aujourd'hui est `EXPIRED`
  partout (champ `status`, filtre `status` de E25, indicateurs, E30 et E31), sans qu'aucun
  traitement n'ait à tourner. Le jour de `validUntil`, le devis est encore `SENT`.
- Une intervention a au plus **un** devis `ACCEPTED` ; elle peut avoir plusieurs devis
  (un devis refusé ou expiré se remplace par un nouveau).
- **Planifier exige un devis accepté** (E4 et E8, étape 5). Déplanifier ne touche pas au devis.
- **Intervention annulée** : ses devis ne changent pas de statut, mais un devis `SENT` n'est plus
  décidable (`allowedActions` vide, E30 et E31 → `409 QUOTE_NOT_DECIDABLE`).
- **Devis `SENT` alors qu'un autre est déjà `ACCEPTED`** : `allowedActions` garde `ACCEPT` et
  `REFUSE` (comme `SUBMIT` en spec 006) ; E30 répond `409 QUOTE_ALREADY_ACCEPTED`.
- Qui a décidé (`decided_by`) est conservé par le serveur pour l'audit, mais n'est pas exposé.
- Une erreur de **lecture** du JSON (prix à virgule, taux inconnu, type invalide) s'arrête au
  premier champ fautif : `errors` n'a alors qu'une entrée. Les erreurs de **validation** sont
  toutes rapportées.

### 7.2 Calcul (serveur seulement)

1. Ligne : `lineExclTaxCents = arrondi(quantity × unitPriceExclTaxCents)`.
2. Par taux de TVA utilisé : `baseExclTaxCents` = somme des `lineExclTaxCents` de ce taux ;
   `vatCents = arrondi(baseExclTaxCents × taux)`. La TVA se calcule **par taux, sur la base
   cumulée**, jamais ligne à ligne.
3. `totalExclTaxCents` = somme des bases ; `totalVatCents` = somme des `vatCents` ;
   `totalInclTaxCents = totalExclTaxCents + totalVatCents`.

`arrondi` : au centime le plus proche, **demi vers le haut** (0,5 → 1), en arithmétique
décimale exacte (jamais de flottant). Exemple de référence (objet `QuoteDetail` du §2) :
12,5 × 4599 = 57 487,5 → 57 488 ; base 10 % = 177 488 → TVA 17 748,8 → 17 749 ; base 20 % =
9 999 → TVA 1 999,8 → 2 000 ; base 5,5 % = 1 990 → TVA 109,45 → 109 ; totaux 189 477 /
19 858 / 209 335.

## 8. Événements et notifications (spec 009)

### 8.1 Transport

- Kafka, topic `posepilot.events.v1`. Clé du message : `<aggregateType>:<aggregateId>`
  (ex. `INTERVENTION:3`). Valeur : l'enveloppe JSON du §8.2, UTF-8.
- **Outbox transactionnel** : l'événement est enregistré dans la même transaction que le
  changement métier ; un relais le publie ensuite. Un changement annulé ne publie rien ; un
  changement validé est publié **au moins une fois** (un doublon est possible, une perte non).
- L'ordre est garanti par agrégat (même clé), pas entre agrégats.
- Tout consommateur est **idempotent** sur `eventId`.
- Un message que le consommateur ne parvient pas à traiter après ses essais n'est jamais perdu :
  il est déposé dans le topic `posepilot.events.v1.DLT` (même clé, même valeur) pour être rejoué.

### 8.2 Enveloppe et événements (schéma version 1)

```json
{
  "eventId": "5b0c1d1e-7f1a-4c58-9d0e-0a1b2c3d4e5f",
  "type": "QUOTE_ACCEPTED",
  "version": 1,
  "occurredAt": "2026-12-09T10:12:00Z",
  "aggregateType": "QUOTE",
  "aggregateId": 7,
  "actor": { "sub": "00000000-0000-4000-8000-000000000005", "name": null },
  "payload": { "quoteId": 7, "number": "DEV-2026-0007", "interventionId": 3, "reference": "INT-2026-0003", "customerId": 4 }
}
```
`actor` vaut `null` pour un événement sans utilisateur. `actor.name` n'est renseigné que pour
un collaborateur (`STORE`, `ADMIN`) ; pour un `CUSTOMER` ou un `ARTISAN` il vaut `null` (aucune
donnée personnelle dans un topic conservé et rejouable : `sub` suffit). `aggregateType` : `INTERVENTION`,
`QUOTE`, `ARTISAN`.

| `type` | Agrégat | Émis par | `payload` |
|---|---|---|---|
| `INTERVENTION_CREATED` | `INTERVENTION` | E11 | `interventionId`, `reference`, `customerId`, `trade` |
| `INTERVENTION_SCHEDULED` | `INTERVENTION` | E4 | `interventionId`, `reference`, `customerId`, `artisanId`, `scheduledDate`, `slot` |
| `INTERVENTION_STATUS_CHANGED` | `INTERVENTION` | E3 | `interventionId`, `reference`, `customerId`, `artisanId` (celui d'avant le changement, ou `null`), `from`, `to` |
| `QUOTE_SENT` | `QUOTE` | E29 | `quoteId`, `number`, `interventionId`, `reference`, `customerId`, `totalInclTaxCents`, `validUntil` |
| `QUOTE_ACCEPTED` | `QUOTE` | E30 | `quoteId`, `number`, `interventionId`, `reference`, `customerId` |
| `QUOTE_REFUSED` | `QUOTE` | E31 | `quoteId`, `number`, `interventionId`, `reference`, `customerId` |
| `ARTISAN_ONBOARDING_SUBMITTED` | `ARTISAN` | E20 | `artisanId`, `name` |
| `ARTISAN_ONBOARDING_APPROVED` | `ARTISAN` | E21 | `artisanId`, `name` |
| `ARTISAN_ONBOARDING_REJECTED` | `ARTISAN` | E22 | `artisanId`, `name`, `reason` |

E4 n'émet que `INTERVENTION_SCHEDULED` (pas de `INTERVENTION_STATUS_CHANGED` en double).

### 8.3 Évolution du schéma

- `version` est celle du schéma du `payload` de ce `type`. Ajouter un champ optionnel ne la
  change pas : un consommateur ignore les champs qu'il ne connaît pas.
- Retirer, renommer ou changer le sens d'un champ : `version` + 1 pour ce `type`, et l'ancienne
  version reste décrite ici tant qu'un consommateur la lit.
- Un consommateur ignore (et journalise) un `type` ou une `version` qu'il ne connaît pas ; ce
  n'est pas une erreur.
- Changer l'enveloppe elle-même : nouveau topic (`posepilot.events.v2`).

### 8.4 Notifications dérivées

Un consommateur de l'API transforme chaque événement en notifications. Un même `eventId`
reçu deux fois ne produit ses notifications qu'**une** fois. Le `message` fait 500 caractères au
plus (tronqué avec « … », par exemple un long motif de refus). Seules les notifications
d'onboarding portent un lien vers l'artisan ; celles d'intervention et de devis renvoient à
l'intervention ou au devis.

| Événement | Destinataires |
|---|---|
| `INTERVENTION_CREATED` | le client |
| `INTERVENTION_SCHEDULED` | l'artisan, le client |
| `INTERVENTION_STATUS_CHANGED` | le client ; l'artisan d'avant si `to` vaut `TO_SCHEDULE` ou `CANCELLED` ; le magasin si `to` vaut `IN_PROGRESS` ou `DONE` |
| `QUOTE_SENT` | le client |
| `QUOTE_ACCEPTED`, `QUOTE_REFUSED` | le magasin |
| `ARTISAN_ONBOARDING_SUBMITTED` | le magasin |
| `ARTISAN_ONBOARDING_APPROVED`, `ARTISAN_ONBOARDING_REJECTED` | l'artisan |

- « Le magasin » : une notification commune à tous les comptes `STORE` et `ADMIN` ; lue par
  l'un, elle est lue pour tous.
- « L'artisan », « le client » : la fiche ; le compte lié la lit. Une fiche sans compte reçoit
  quand même ses notifications (lisibles dès qu'un compte est lié).
- `Notification.type` est le `type` de l'événement ; `message` est une phrase en français
  écrite par le serveur ; `interventionId`, `quoteId`, `artisanId` servent de lien, `null`
  quand ils ne s'appliquent pas.
- Les notifications ne sont pas poussées : le front interroge E37 périodiquement.

## 9. Hors contrat (assumé)

Téléversement de pièces ; création de comptes Keycloak par l'API ; lien compte ↔ fiche client
autrement que par les données de démonstration ; plusieurs magasins ; notifications par
e-mail ou en temps réel ; expiration d'une assurance après validation ; suppression d'un
devis, d'un client ou d'un artisan.

## 10. Journal des versions

**Version 3 (specs 004 à 010, 2026-12-09)** — par rapport à la version 2 :

| Élément | Version 2 | Version 3 |
|---|---|---|
| Authentification | aucune | jeton porteur OIDC obligatoire, `401 UNAUTHENTICATED`, `403 FORBIDDEN` (§6) |
| Rôles et cloisonnement | — | 4 rôles, matrice (§6.3), `404` pour la ressource d'un autre (§6.4) |
| Limitation de débit | aucune | `429 RATE_LIMITED` par nginx, par IP, lecture et écriture (§6.7) |
| Journalisation de sécurité | aucune | événements `SECURITY` structurés, E41 rapports CSP (§6.8) |
| `Hold` | `holdId`, `expiresAt` | + `heldBy` |
| `InterventionDetail` | — | `allowedTransitions` selon l'appelant ; + `schedulable`, `quote` |
| `InterventionSummary` | `customerName` | + `customerId` (le client devient une fiche) |
| E1 | — | + `customerId`, `sort` ; cloisonnement |
| E3 | 5 vérifications | 6 (+ `403` pour un artisan hors `IN_PROGRESS` / `DONE`) |
| E4, E8 | 11 étapes | 13 (+ devis accepté, + disponibilités) ; « inactif » devient « non planifiable » |
| `Artisan` | `trade` | `trades[]` ; + `engagementType`, `siret`, `onboardingStatus` |
| E7 | artisan créé planifiable | créé `INVITED` ; `trades`, `engagementType`, `siret` |
| Endpoints | E1 à E9 | + E10 à E40 |
| Codes d'erreur | 12 codes | + 16 codes (§4) |
| Événements | — | Kafka, outbox, schéma versionné (§8) |

**Version 2 (spec 002, 2026-12-09)** — par rapport à la version 1 :

| Élément | Version 1 | Version 2 |
|---|---|---|
| Emplacement | bloc `CONTRAT` du `plan.md` de la spec 001 de chaque dépôt | ce fichier, `docs/contrat-api.md` |
| Valeurs de `Trade` | `CUISINE`, `SALLE_DE_BAIN`, `MENUISERIE`, `REVETEMENT_SOL` | `KITCHEN`, `BATHROOM`, `CARPENTRY`, `FLOORING` (même ordre ; anciennes valeurs refusées : `400 VALIDATION_ERROR`) |
| Occupation | 1 intervention par artisan et par **jour** | 1 par artisan et par **demi-journée** (`Slot`) |
| `InterventionSummary` | — | + `slot` |
| `InterventionDetail` | — | + `version` |
| E1 | `status`, `artisanId`, `page`, `size` | + `q`, `dateFrom`, `dateTo` |
| E3, corps | `{ to }` | `{ to, version }` |
| E4, corps | `{ scheduledDate, artisanId }` | `{ scheduledDate, slot, artisanId, version }` |
| E4, vérifications | 8 étapes | 11 étapes (+ version, date trop lointaine, hold d'un autre) |
| E5 | `date` | `date` et `slot` obligatoires ; exclut aussi les créneaux tenus par un autre |
| E7, `name` | non vide, 100 caractères au plus | 2 à 100 caractères après suppression des espaces aux bords |
| E8, E9 | — | nouveaux (holds) |
| Codes d'erreur | 9 codes | + `STALE_VERSION`, `SLOT_HELD`, `DATE_TOO_FAR` |
| `ARTISAN_UNAVAILABLE` | artisan occupé ce jour-là | créneau occupé |
| Borne haute des dates de rendez-vous | aucune | aujourd'hui + 1 an |

**Version 1 (spec 001, 2026-12-09)** — E1 à E7, erreurs RFC 9457.
