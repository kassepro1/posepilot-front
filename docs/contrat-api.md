# Contrat API PosePilot

**Version 2** — spec 002 « Rendez-vous et concurrence » (2026-12-09). Version 1 : spec 001.

Ce fichier est **la seule source du contrat**. Il vit dans `posepilot-api/docs/contrat-api.md`
et se recopie **à l'identique, fichier entier**, dans `posepilot-front/docs/contrat-api.md`.
Tout changement se fait dans le dépôt de l'API d'abord, puis se recopie (`cp`).
`scripts/check-harness.sh` compare les deux fichiers octet pour octet quand les deux dépôts
sont côte à côte. Le journal des versions est en §6.

## 1. Généralités

- Préfixe : `/api/v1`. JSON UTF-8. Pas d'authentification.
- Identifiants : entiers (`number`), sauf `holdId` (UUID, `string`).
- Dates : `scheduledDate`, `date`, `dateFrom`, `dateTo` au format `YYYY-MM-DD` ; `createdAt`,
  `at` et `expiresAt` en ISO-8601 UTC (suffixe `Z`, précision non contractuelle).
- « Aujourd'hui » est la date du serveur en zone `Europe/Paris`.
- Un champ sans valeur est présent et vaut `null` (jamais omis).
- Tout identifiant du contrat (champ, paramètre, valeur d'enum, code d'erreur) est en anglais.
  Seuls `detail` et `errors[].message` sont en français ; les libellés affichés sont traduits
  par le front.
- Enums (valeurs exactes, en majuscules) :
  - `Trade` : `KITCHEN`, `BATHROOM`, `CARPENTRY`, `FLOORING`
  - `InterventionStatus` : `TO_SCHEDULE`, `SCHEDULED`, `IN_PROGRESS`, `DONE`, `CANCELLED`
  - `Slot` (demi-journée) : `MORNING`, `AFTERNOON`
- Transitions autorisées (ordre contractuel du champ `allowedTransitions`) :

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

## 2. Objets

`Artisan`
```json
{ "id": 1, "name": "Atelier Martin", "trade": "KITCHEN", "phone": "0612345678", "active": true }
```

`InterventionSummary`
```json
{
  "id": 3,
  "reference": "INT-2026-0003",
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

`InterventionDetail` : tous les champs d'`InterventionSummary`, plus :
```json
{
  "version": 4,
  "allowedTransitions": ["IN_PROGRESS", "TO_SCHEDULE", "CANCELLED"],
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

`Hold`
```json
{ "holdId": "7c0e1f0a-4a1e-4f0b-9a57-0c1d2e3f4a5b", "expiresAt": "2026-12-09T09:05:00Z" }
```

`Page<T>`
```json
{ "content": [], "page": 0, "size": 20, "totalElements": 12, "totalPages": 1 }
```

## 3. Endpoints

| # | Méthode et chemin | Succès |
|---|---|---|
| E1 | `GET /api/v1/interventions` | `200` `Page<InterventionSummary>` |
| E2 | `GET /api/v1/interventions/{id}` | `200` `InterventionDetail` |
| E3 | `POST /api/v1/interventions/{id}/transitions` | `200` `InterventionDetail` |
| E4 | `POST /api/v1/interventions/{id}/schedule` | `200` `InterventionDetail` |
| E5 | `GET /api/v1/interventions/{id}/available-artisans` | `200` `Artisan[]` |
| E6 | `GET /api/v1/artisans` | `200` `Artisan[]` |
| E7 | `POST /api/v1/artisans` | `201` `Artisan` + en-tête `Location: /api/v1/artisans/{id}` |
| E8 | `POST /api/v1/interventions/{id}/holds` | `201` `Hold` |
| E9 | `DELETE /api/v1/interventions/{id}/holds/{holdId}` | `204` sans corps |

**E1 — liste des interventions.** Paramètres de requête, tous optionnels :

| Paramètre | Type | Défaut | Règle |
|---|---|---|---|
| `status` | `InterventionStatus` | aucun | filtre exact |
| `artisanId` | entier | aucun | filtre exact |
| `q` | texte, 100 caractères au plus | aucun | contenu dans `reference` **ou** dans `customerName`, sans tenir compte de la casse ni des accents ; espaces supprimés aux bords ; vide = pas de filtre ; `%` et `_` sont des caractères ordinaires ; plus de 100 caractères → `400 VALIDATION_ERROR` (champ `q`) |
| `dateFrom` | date | aucun | `scheduledDate` ≥ `dateFrom` (borne incluse) |
| `dateTo` | date | aucun | `scheduledDate` ≤ `dateTo` (borne incluse) |
| `page` | entier ≥ 0 | `0` | sinon `400 VALIDATION_ERROR` |
| `size` | entier de 1 à 100 | `20` | sinon `400 VALIDATION_ERROR` |

Les filtres se combinent (ET). Dès qu'une borne de date est présente, les interventions sans
`scheduledDate` sont exclues. Les bornes acceptent toute date valide, passée ou future.
`dateFrom` > `dateTo` → `400 VALIDATION_ERROR` avec une entrée `errors` sur le champ `dateTo`.
Tri fixe : `createdAt` décroissant, puis `id` décroissant. Une page au-delà de la dernière
renvoie `content: []` (pas d'erreur).

**E2 — détail.** `404 NOT_FOUND` si l'identifiant est inconnu.

**E3 — changer de statut.** Corps (les deux champs sont obligatoires) :
```json
{ "to": "IN_PROGRESS", "version": 4 }
```
`version` est celle du dernier `InterventionDetail` lu. Vérifications, **dans cet ordre** :

1. corps invalide ou champ absent → `400 VALIDATION_ERROR`
2. intervention inconnue → `404 NOT_FOUND`
3. `version` différente de la version courante → `409 STALE_VERSION`
4. `to` vaut `SCHEDULED` → `400 USE_SCHEDULE_ENDPOINT`
5. transition absente du tableau → `409 TRANSITION_NOT_ALLOWED`

**E4 — planifier.** Corps (les quatre champs sont obligatoires) :
```json
{ "scheduledDate": "2026-12-15", "slot": "MORNING", "artisanId": 1, "version": 4 }
```
Vérifications, **dans cet ordre** (la première qui échoue donne la réponse) :

1. corps invalide ou champ absent → `400 VALIDATION_ERROR`
2. intervention inconnue → `404 NOT_FOUND`
3. `version` différente de la version courante → `409 STALE_VERSION`
4. statut courant qui n'autorise pas `SCHEDULED` → `409 TRANSITION_NOT_ALLOWED`
5. `scheduledDate` avant aujourd'hui (aujourd'hui est accepté) → `400 DATE_IN_PAST`
6. `scheduledDate` après aujourd'hui + 1 an (aujourd'hui + 1 an est accepté) → `400 DATE_TOO_FAR`
7. artisan inconnu → `404 NOT_FOUND`
8. artisan inactif → `409 ARTISAN_INACTIVE`
9. métier de l'artisan différent de celui de l'intervention → `409 ARTISAN_TRADE_MISMATCH`
10. créneau occupé → `409 ARTISAN_UNAVAILABLE`
11. créneau tenu par un hold actif d'une **autre** intervention → `409 SLOT_HELD`

En cas d'erreur, rien n'est modifié. En cas de succès, le hold éventuel de l'intervention
est supprimé (consommé). Aucun hold n'est exigé pour planifier (§5.3).

**E5 — artisans disponibles.** Paramètres obligatoires `date=YYYY-MM-DD` et `slot` (`Slot`).
Renvoie les artisans actifs, du métier de l'intervention, dont ce créneau n'est ni occupé ni
tenu par un hold actif d'une autre intervention, triés par `name` croissant (liste vide
possible). Le hold de l'intervention `{id}` elle-même n'écarte pas l'artisan. Erreurs :
`400 VALIDATION_ERROR` (`date` ou `slot` absent ou mal formé), `400 DATE_IN_PAST`,
`400 DATE_TOO_FAR`, `404 NOT_FOUND`.

**E6 — liste des artisans.** Paramètres optionnels `trade` (`Trade`) et `active`
(`true`/`false`). Tri par `name` croissant. Pas de pagination.

**E7 — créer un artisan.** Corps :
```json
{ "name": "Atelier Martin", "trade": "KITCHEN", "phone": "0612345678" }
```
Règles : `name` obligatoire, de 2 à 100 caractères **après** suppression des espaces aux
bords (c'est la valeur sans ces espaces qui est enregistrée) ; `trade` obligatoire ; `phone`
obligatoire, au format français à 10 chiffres sans séparateur : `^0[1-9][0-9]{8}$`.
L'artisan créé est actif. Erreur : `400 VALIDATION_ERROR`, une entrée `errors` par champ fautif.

**E8 — poser un hold (verrou temporaire de créneau).** Corps (les trois champs sont obligatoires) :
```json
{ "artisanId": 1, "scheduledDate": "2026-12-15", "slot": "MORNING" }
```
Mêmes vérifications que E4, dans le même ordre, **sans** l'étape 3 (pas de `version` : un
hold ne modifie pas l'intervention). Succès : `201` et un `Hold` dont `expiresAt` vaut
l'instant du serveur + la durée de vie du hold (§5.2). Si l'intervention avait déjà un hold,
il est remplacé dans la même opération.

**E9 — libérer un hold.** `204` que le hold existe encore ou non (idempotent : déjà
libéré, expiré, consommé, ou d'une autre intervention → `204`, rien n'est supprimé à tort).
Erreurs : `404 NOT_FOUND` (intervention inconnue), `400 VALIDATION_ERROR` (`holdId` qui n'est
pas un UUID).

## 4. Erreurs (RFC 9457)

Toute réponse d'erreur a le type de contenu `application/problem+json` et ce corps :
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
`size`…). `errors` peut être vide quand l'erreur ne vise aucun champ précis (JSON illisible).
`DATE_IN_PAST` et `DATE_TOO_FAR` n'ont pas de champ `errors` : ils visent toujours le champ
date de la requête (`scheduledDate` pour E4 et E8, `date` pour E5).

| `code` | Statut | Cas |
|---|---|---|
| `VALIDATION_ERROR` | 400 | champ invalide ou absent, paramètre mal typé, valeur d'enum inconnue, JSON illisible, `dateFrom` > `dateTo` |
| `DATE_IN_PAST` | 400 | date de rendez-vous antérieure à aujourd'hui |
| `DATE_TOO_FAR` | 400 | date de rendez-vous postérieure à aujourd'hui + 1 an |
| `USE_SCHEDULE_ENDPOINT` | 400 | `to: "SCHEDULED"` envoyé à E3 |
| `NOT_FOUND` | 404 | intervention ou artisan inconnu, route inconnue |
| `TRANSITION_NOT_ALLOWED` | 409 | transition absente du tableau des transitions |
| `ARTISAN_INACTIVE` | 409 | artisan inactif |
| `ARTISAN_TRADE_MISMATCH` | 409 | métier différent |
| `ARTISAN_UNAVAILABLE` | 409 | créneau (artisan, date, demi-journée) déjà occupé |
| `STALE_VERSION` | 409 | `version` envoyée différente de la version courante, ou modification concurrente de la même intervention |
| `SLOT_HELD` | 409 | créneau tenu par un hold actif d'une autre intervention |
| `INTERNAL_ERROR` | 500 | toute erreur non prévue (aucun détail technique dans `detail`) |

## 5. Réservations et concurrence

### 5.1 Version (verrouillage optimiste)

- E2 renvoie `version`. E3 et E4 la renvoient au serveur ; toute réponse `200` de E3 ou E4
  porte la nouvelle version.
- Version différente → `409 STALE_VERSION`, rien n'est modifié. Le client relit E2 avant de
  réessayer ; il ne réessaie jamais seul.
- Deux requêtes E3 ou E4 simultanées sur la même intervention avec la même version :
  exactement une réussit, l'autre reçoit `409 STALE_VERSION`.
- Poser ou libérer un hold ne change pas `version`.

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

## 6. Journal des versions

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
