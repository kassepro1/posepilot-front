# Plan 005 — Clients, création d'intervention et espace client (front)

Spec : [spec.md](spec.md) · Tâches : [tasks.md](tasks.md) · Suivi : [tracking.md](tracking.md) ·
Contrat : [docs/contrat-api.md](../../docs/contrat-api.md) (copie : ne pas la modifier ici)

Conventions imposées (rappel, [AGENTS.md](../../AGENTS.md)) : code en anglais, libellés par
`labels.ts` ; aucune logique métier ni décision de droit dans le front ; validation locale =
ergonomie ; Material UI seul ; aucune dépendance à ajouter.

## 1. Fichiers touchés

```
src/
├── features/customers/ (NOUVEAU)
│   ├── api.ts · types.ts · validation.ts · listParams.ts
│   ├── components/  CustomerTable · CustomerForm · CustomerPicker (recherche + choix, réutilisé par la création d'intervention)
│   └── pages/       CustomersPage · CustomerDetailPage
├── features/interventions/
│   ├── api.ts            + E11 ; E1 (+ customerId, sort)
│   ├── types.ts          + customerId, InterventionSort, CreateInterventionRequest
│   ├── validation.ts     + règles de création
│   ├── listParams.ts     + customerId, sort (liste blanche)
│   ├── pages/            NewInterventionPage · MyInterventionsPage (liste réutilisée, préréglée)
│   └── components/       InterventionInfo (lien client)
├── shared/auth/navigation.ts   + Clients, Mes interventions
├── shared/api/types.ts         + Customer
└── app/routes.tsx              /customers, /customers/:id, /interventions/new, /my/interventions
```

`CustomerPicker` est importé par `features/interventions` : il monte dans `shared/ui` s'il
ne dépend que de `shared/api` (règle « une feature n'importe pas dans une autre »).

## 2. Contrat consommé

| Appel | Usage |
|---|---|
| E12 | liste, recherche, sélecteur de client |
| E13, E15 | formulaire (création, modification) |
| E14 | fiche |
| E11 | création d'intervention |
| E1 | `customerId` (fiche), `sort=SCHEDULED_ASC` (espace client) |

## 3. Règles d'écran

- **« Mes interventions »** n'envoie pas `customerId` : l'API cloisonne. La page est
  `InterventionListPage` avec des préréglages (tri, colonnes, pas de filtres magasin), pas une copie.
- **Le lien vers la fiche client** s'affiche si la navigation de l'utilisateur contient
  « Clients » (même table que le menu) : aucune autre condition de rôle dans un composant.
- **Préremplissage de l'adresse** : ergonomie ; l'utilisateur peut la changer, l'API valide.
- **Validation locale** (`validation.ts`) : nom 2..120 après `trim`, e-mail (un `@`, un point
  après, 254 au plus : volontairement plus lâche que l'API, qui tranche), téléphone
  `^0[1-9][0-9]{8}$`, adresse 5..255.
- **Anti double soumission** : motif de la 002 (bouton désactivé + pas de mutation en cours).

## 4. Tests

| AC | Où |
|---|---|
| AC-43, AC-44, AC-48 | `features/customers/pages/CustomersPage.test.tsx`, `validation.test.ts`, `listParams.test.ts` |
| AC-45 | `features/interventions/pages/NewInterventionPage.test.tsx` |
| AC-46 | `features/interventions/pages/MyInterventionsPage.test.tsx` |
| AC-47 | `InterventionDetailPage.test.tsx`, `CustomerDetailPage.test.tsx` |

Réponses simulées tirées des exemples du contrat (§2 `Customer`).

## 5. Décisions et limites assumées

- Formulaire client dans la page (pas de fenêtre de dialogue), comme l'artisan en 001.
- Pas de saisie assistée d'adresse.
- L'espace client réutilise la liste : mêmes états, mêmes tests de base.

### Écarts au plan

Décidés pendant l'implémentation (2026-12-09) ; aucun ne touche au contrat.

1. **Pas de `MyInterventionsPage.tsx`** : la route `/my/interventions` rend `InterventionListPage mine`
   (préréglage : `sort=SCHEDULED_ASC`, pas de filtre du tout, pas de colonne client, pas de bouton,
   pas d'appel à E6). Le plan disait déjà « pas une copie » ; le test garde le nom `MyInterventionsPage.test.tsx`.
2. **Création d'un client sur place** dans « Nouvelle intervention » (demande de l'orchestrateur : « choix
   **ou création** du client ») : panneau latéral « Nouveau client » qui réutilise `CustomerForm` ; le
   client créé est choisi et son adresse préremplit le chantier. Pour ne pas importer une feature dans une
   autre, `src/app/routes.tsx` assemble : `NewInterventionPage newCustomerForm={…}` et
   `CustomerDetailPage interventions={…}` (props de rendu). Même motif pour la fiche client, qui affiche
   `CustomerInterventions` (feature interventions).
3. **Montés dans `shared`** (servent deux fois) : `api/customers.ts` (E12, E14 : liste, sélecteur, fiche,
   libellé du filtre client), `ui/CustomerPicker.tsx` (prévu), `ui/Pagination.tsx` (prop `unit`),
   `ui/urlParams.ts` (`normalizeQuery`, `readPage`, `POSITIVE_ID`), `ui/useSearchText.ts` (champ de
   recherche relié à `q`, tiré de `InterventionFilters`), `ui/Absent.tsx`, `ui/descriptionList.ts`.
4. **Filtre client de la liste** : `customerId` en liste blanche dans l'URL, envoyé à E1, affiché
   (« Client : Mme Durand », nom lu par E14) et retirable ; on y arrive par la fiche client (« Voir les
   N interventions » quand elles tiennent sur plus d'une page). Pas de sélecteur de client dans la barre
   de filtres : la recherche `q` porte déjà sur le nom du client.
5. **Retour depuis le détail** : vers la première entrée de navigation (« ← Interventions » au magasin,
   « ← Mes interventions » pour l'intervenant et le client), au lieu de `/interventions` en dur.
6. **`useNavigation()`** (dans `shared/auth/me.ts`) : les entrées de menu de l'utilisateur ; le lien vers
   la fiche client et le bouton « Nouvelle intervention » s'affichent si elles contiennent `/customers`.
   Aucun rôle dans `src/features` (le test de source d'AC-39 reste vert).
7. **E2E 3 (spec 004)** visait `/interventions` pour prouver le `403` d'un `CUSTOMER` ; la 005 lui ouvre E1.
   Il vise désormais `/customers` (E12, toujours refusé au client). E2E 1 : menus mis à jour (« Clients »,
   « Mes interventions » du client).
