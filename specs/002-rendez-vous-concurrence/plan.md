# Plan 002 — Rendez-vous par demi-journée et concurrence (front)

Spec : [spec.md](spec.md) · Tâches : [tasks.md](tasks.md) · Suivi : [tracking.md](tracking.md) ·
Contrat : [docs/contrat-api.md](../../docs/contrat-api.md) (version 2, copie du back : ne pas la modifier ici)

Le plan de la 001 reste la référence de l'architecture et du design
([plan 001](../001-ecrans-pilotage/plan.md), §2 à §4). Ce plan ne décrit que ce qui change.
Une phrase de la 001 est remplacée : « ni de validation au-delà de `required` » devient le §5
ci-dessous. Aucune dépendance npm à ajouter.

## 1. Fichiers touchés

```
src/
├── shared/
│   ├── api/     client.ts (+ méthode DELETE, réponse 204 sans corps, option keepalive) ·
│   │            types.ts (+ SLOTS / Slot ; TRADES en anglais)
│   └── ui/      labels.ts (+ SLOT_LABELS, clés de TRADE_LABELS en anglais, + ACTION_LABELS rapatrié) · format.ts (+ date et créneau, heure d'expiration) ·
│                useDebouncedValue.ts (NOUVEAU : sert à la recherche et aux holds)
└── features/
    ├── interventions/
    │   ├── types.ts        + slot, version, Hold, HoldRequest ; ScheduleRequest et corps de transition avec version ;
    │   │                   InterventionListParams + q, dateFrom, dateTo
    │   ├── api.ts          E1 (+ q, dateFrom, dateTo, enabled) · E5 (+ slot) · E3/E4 (+ version) · E8, E9
    │   ├── listParams.ts   liste blanche de q, dateFrom, dateTo
    │   ├── validation.ts   NOUVEAU : fonctions pures (planification, intervalle de dates)
    │   ├── useSlotHold.ts  NOUVEAU : cycle de vie du hold du formulaire
    │   └── components/     InterventionFilters (recherche, Du, Au) · ScheduleForm (créneau, hold, validation) ·
    │                       StaleVersionNotice (NOUVEAU) · InterventionTable, InterventionInfo (créneau)
    └── artisans/
        ├── validation.ts   NOUVEAU : fonction pure
        └── components/ArtisanForm.tsx
```

## 2. Contrat consommé

| Appel | Changement |
|---|---|
| E1 | paramètres `q`, `dateFrom`, `dateTo` (envoyés seulement s'ils sont présents et valides) |
| E2 | réponse : `slot`, `version` |
| E3 | corps `{ to, version }` |
| E4 | corps `{ scheduledDate, slot, artisanId, version }` |
| E5 | paramètres `date` **et** `slot` ; la clé de requête contient les deux |
| E8 | `POST .../holds` → `{ holdId, expiresAt }` |
| E9 | `DELETE .../holds/{holdId}` → `204` (toujours, même si le hold n'existe plus) |

`version` vient toujours du détail **affiché** (`useIntervention(id).data.version`) au moment
du clic, jamais d'une copie gardée dans un état local.

Codes que l'écran traite à part (le `code` est contractuel, le texte de `detail` non) :

| Code | Traitement |
|---|---|
| `STALE_VERSION` | `StaleVersionNotice` : phrase fixe « L'intervention a été modifiée entre-temps. » + bouton « Recharger » (§4) |
| `DATE_IN_PAST`, `DATE_TOO_FAR` | `detail` affiché sous le champ date |
| `VALIDATION_ERROR` | chaque `errors[].message` sous le champ `errors[].field` |
| tout autre | `detail` dans l'alerte existante (`ErrorMessage`) |

Ce routage décide **où** un message s'affiche, jamais de ce qui est permis.

## 3. Liste : recherche et dates

- L'URL reste la source de vérité (`readListParams` / `writeListParams`). Liste blanche :
  `q` : `trim`, gardé s'il fait de 1 à 100 caractères ; `dateFrom`, `dateTo` : `YYYY-MM-DD`
  **et** date réelle (aller-retour par `Date` : `2026-02-31` est écartée).
- Recherche : le champ a son état local (frappe immédiate) ; `useDebouncedValue(texte, 300)`
  écrit `q` dans l'URL, page 0. Le champ se resynchronise si l'URL change par ailleurs
  (retour arrière). `maxLength={100}`.
- Dates : `<input type="date">`, écriture immédiate dans l'URL (pas de frappe à temporiser).
- Intervalle invalide (`dateFrom > dateTo`, comparaison de chaînes ISO) : les deux valeurs
  restent dans l'URL et dans les champs, le message s'affiche sous « Au », et la requête E1
  est désactivée (`enabled: false`). Attention : une requête désactivée reste `isPending` ;
  l'écran affiche alors le message, ni « Chargement… » ni tableau.
- Une erreur `400` de E1 avec `errors[]` s'affiche sous le filtre concerné, en plus de l'alerte.
- Le message « aucune intervention ne correspond à ces filtres » tient compte des trois
  nouveaux filtres.

## 4. Détail : version et « modifiée entre-temps »

- `useChangeStatus` et `useSchedule` reçoivent `version` dans leur corps (pas de nouvel état).
- Sur `ApiError` de code `STALE_VERSION` (E3 ou E4) : `StaleVersionNotice` à la place de
  l'alerte habituelle. « Recharger » = invalider le détail **et** `reset()` de la mutation
  concernée. Aucun rechargement ni réessai automatique : l'utilisateur doit voir le nouvel
  état avant de rejouer son action.
- Le formulaire de planification garde son état tant que `SCHEDULED` reste proposé (règle de
  la leçon L3 : l'ouverture se dérive de `allowedTransitions`).

## 5. Formulaire de planification et hold

Champs, dans l'ordre : date (`<input type="date">`, `min` = aujourd'hui, `max` = aujourd'hui
+ 1 an), créneau (`<select>` : Matin, Après-midi), artisan (`<select>` alimenté par E5).

- E5 part quand date et créneau sont choisis et valides localement. Changer l'un des deux vide
  l'artisan.
- **Hold** — `useSlotHold(interventionId, choix)` où `choix` vaut
  `{ artisanId, scheduledDate, slot }` quand les trois sont choisis, sinon `null` :
  1. le choix est temporisé (`useDebouncedValue(choix, 300)`) ;
  2. à chaque changement du choix temporisé : si un hold est tenu, `DELETE` ; puis, si le
     choix n'est pas `null`, `POST` ; le `Hold` reçu est gardé dans le hook ;
  3. les appels sont **sérialisés** (un seul en vol, le suivant attend) et **le dernier choix
     gagne** : une réponse arrivée pour un choix qui n'est plus le choix courant est libérée
     (`DELETE`) au lieu d'être gardée ;
  4. au démontage (bouton « Fermer », navigation, planification réussie) : `DELETE` du hold
     tenu, avec `keepalive: true` pour qu'il parte aussi quand l'onglet se ferme. Après une
     planification réussie ce `DELETE` est sans effet (`204`) : il est toléré, pas exigé.
  Filet côté serveur : E8 remplace de lui-même l'ancien hold de l'intervention et E9 est
  idempotent ; l'ordre d'arrivée des appels ne peut donc rien laisser traîner au-delà de la
  durée de vie du hold.
- Hold posé : phrase discrète (classe `quiet` existante) « Créneau réservé pour vous jusqu'à
  14 h 05. » (heure locale de `expiresAt`). Pas de compte à rebours, pas de renouvellement.
- `POST .../holds` refusé : `409` → alerte avec `detail`, artisan vidé, E5 invalidée ; autre
  erreur → routage du §2. Un échec de hold ne bloque jamais le bouton de planification :
  c'est E4 qui tranche.
- Hold expiré pendant la saisie : rien à faire côté front. La planification part ; l'API
  accepte si le créneau est libre, sinon `409` (affiché comme tout refus, saisie conservée).
- Planification refusée par `409 SLOT_HELD` ou `ARTISAN_UNAVAILABLE` : E5 invalidée, pour que
  la liste des artisans reflète l'état réel.

## 6. Validation locale (ergonomie seulement)

**Le front ne remplace jamais la règle serveur.** Les fonctions de `validation.ts` recopient
des formats du contrat pour éviter un aller-retour ; en cas de divergence, l'API a raison et
c'est le front qu'on corrige. Elles ne portent aucune règle d'état (disponibilité,
transitions, version).

| Formulaire | Champ | Règle locale | Message |
|---|---|---|---|
| Artisan | `name` | obligatoire ; 2 à 100 caractères après `trim` | « Le nom est obligatoire. » / « Le nom fait de 2 à 100 caractères. » |
| Artisan | `trade` | obligatoire | « Le métier est obligatoire. » |
| Artisan | `phone` | obligatoire ; `^0[1-9][0-9]{8}$` | « Le téléphone doit comporter 10 chiffres, sans espace. » |
| Planification | `scheduledDate` | obligatoire ; ≥ aujourd'hui ; ≤ aujourd'hui + 1 an (date locale du navigateur) | « La date est obligatoire. » / « Choisissez aujourd'hui ou une date à venir. » / « Choisissez une date à un an au plus. » |
| Planification | `slot`, `artisanId` | obligatoires | « Le créneau est obligatoire. » / « L'artisan est obligatoire. » |
| Filtres | `dateTo` | `dateFrom ≤ dateTo` | « La date de fin doit être égale ou postérieure à la date de début. » |
| Filtres | `q` | 100 caractères au plus (`maxLength`) | — |

Mécanique, identique partout :

- `<form noValidate>` : ce sont nos messages qui s'affichent, pas les bulles du navigateur
  (les attributs `required`, `min`, `max`, `maxLength` restent, pour les lecteurs d'écran et
  le clavier mobile).
- La validation tourne à la soumission ; invalide → messages sous les champs, focus sur le
  premier champ fautif, **aucune requête**. Un champ corrigé perd son message à la frappe.
- Affichage par `shared/ui/Field` (déjà `aria-invalid` + `aria-describedby` sur le message) :
  `error = erreurLocale ?? erreurServeur`. Les filtres de la liste passent aussi par `Field`.
- Le front envoie la valeur saisie telle quelle ; c'est l'API qui supprime les espaces du nom.

## 7. Anti double soumission

Chaque soumission fait les deux : bouton `disabled={mutation.isPending}` **et** sortie
immédiate du gestionnaire si `mutation.isPending` (Entrée ou double-clic avant le rendu).
Concerné : `ScheduleForm`, `StatusActions` (toutes les actions désactivées dès qu'une
transition **ou** une planification est en cours), `ArtisanForm`. Pas de mise à jour
optimiste, comme en 001.

## 8. Tests

`fetch` simulé (`src/test/api.ts`), application rendue par `renderAt`. Les réponses simulées
(`src/test/fixtures.ts`) reprennent les exemples du contrat version 2 (`slot`, `version`).

| AC | Où |
|---|---|
| AC-15, AC-23, AC-24, AC-25 | `InterventionListPage.test.tsx`, `listParams.test.ts` |
| AC-16 à AC-22, AC-27, AC-28 | `InterventionDetailPage.test.tsx` |
| AC-22, AC-26, AC-28 | `ArtisansPage.test.tsx` |
| AC-26, AC-27 (règles pures) | `validation.test.ts` de chaque feature |
| AC-29 | `ArtisansPage.test.tsx`, `InterventionListPage.test.tsx` |
| client `DELETE` / `204` | `client.test.ts` (rattaché à AC-20) |

Temporisation : horloge simulée de Vitest avec user-event (`vi.useFakeTimers` +
`userEvent.setup({ advanceTimers })`), ou horloge réelle et `waitFor` ; dans les deux cas le
test prouve « aucun appel avant 300 ms » **et** « un seul appel après ». Lire la doc de
Vitest 5 et de user-event 14 sur ce point et noter la source (leçon L1).

## 9. Pièges connus (à lire avant de coder)

1. **Leçon L3** : un rappel `onSuccess` passé à `mutate` ne part pas si le composant est
   démonté. La libération du hold au démontage passe par le nettoyage d'un effet, pas par un
   rappel de mutation.
2. **`StrictMode`** monte les effets deux fois en développement : le nettoyage doit annuler la
   temporisation, sinon deux `POST .../holds` partent. À constater dans le navigateur.
3. **`client.ts`** fait `response.json()` sur toute réponse 2xx : un `204` n'a pas de corps.
4. **Requête désactivée** : `isPending` reste vrai (§3).
5. **Types** : `slot` vaut `null` quand `scheduledDate` vaut `null` ; ne pas l'afficher seul.
6. Les commentaires « plan §5 » de `shared/api/types.ts` et `test/fixtures.ts` pointent
   désormais sur `docs/contrat-api.md` : les corriger au passage.
7. **nginx** : vérifier que `DELETE` est bien relayé vers l'API (constat réel, tâche T15).

## 10. Décisions et limites assumées

- **Phrase « modifiée entre-temps » portée par le front**, déclenchée par le code
  `STALE_VERSION` : le texte est imposé par la demande, et `detail` n'est pas contractuel.
- **Pas de `DELETE` exigé après une planification réussie** : le serveur a consommé le hold.
- **Pas de compte à rebours ni de renouvellement** du hold : 5 minutes couvrent le choix ; à
  l'expiration, la planification reste possible si le créneau est libre.
- **Fermeture brutale de l'onglet pendant un `POST .../holds` en vol** : le `holdId` n'est
  pas encore connu, le hold expire seul.
- **« Aujourd'hui » local** (navigateur) pour la validation de date, alors que l'API compte
  en `Europe/Paris` : écart possible autour de minuit, tranché par l'API.
- **Téléphone** : pas de mise en forme ni de retrait des espaces par le front ; le message
  dit « sans espace ».

## 11. Conventions de code (retours de Momar, 2026-12-09)

Règles dans [AGENTS.md](../../AGENTS.md) §3 bis ; voici comment la 002 les applique.

- **Code en anglais, interface en français.** Seul écart existant : les valeurs de `Trade`.
  `TRADES` devient `['KITCHEN', 'BATHROOM', 'CARPENTRY', 'FLOORING']` (contrat §1) ; les
  réponses simulées et les tests suivent. `artisan` reste `artisan` : terme métier du magasin.
- **Table de traduction unique** : `src/shared/ui/labels.ts` porte `TRADE_LABELS`,
  `STATUS_LABELS`, `SLOT_LABELS` et `ACTION_LABELS` (ce dernier quitte
  `features/interventions/labels.ts`, qui disparaît). Chaque table est un
  `Record<Enum, string>` : une valeur du contrat sans libellé ne compile pas. Aucun libellé
  d'enum écrit en dur dans un composant.
- **Garde** : contrôle 5 de `scripts/check-harness.sh` (aucune ancienne valeur dans `src/`,
  hors `labels.ts`).
- Les règles « DTO » et « validation au service » visent le back. Leur pendant ici : les types
  de `types.ts` sont ceux du contrat, sans champ inventé, et un champ porte le nom de son type.

### Écarts au plan

1. **`DATE_IN_PAST` / `DATE_TOO_FAR` : sous le champ date *et* dans l'alerte.** Le §2 les met sous le champ seulement,
   mais AC-10 (001, toujours vrai) exige le `detail` dans `role="alert"`. Les deux s'affichent ; même phrase deux fois.
2. **« Recharger »** invalide le détail par préfixe de clé : E5 est redemandé avec lui (même requête, moins de code).
3. **Pas de `maxLength` sur le nom d'artisan** : il rendait impossible le message « plus de 100 caractères » d'AC-26.
   La recherche `q` garde `maxLength={100}` (AC-23).
4. **Occupation globale des mutations** : `useInterventionBusy` (`useIsMutating` sur la clé du détail) désactive les
   actions de statut **et** le bouton de planification dès qu'une transition ou une planification est en cours.
5. **Date non planifiée au détail** : un tiret (AC-15) au lieu de « Non planifiée » ; colonne et libellé « Rendez-vous ».
6. **Phrase « modifiée entre-temps »** écrite avec l'apostrophe typographique de l'interface : « L’intervention a été modifiée entre-temps. »
