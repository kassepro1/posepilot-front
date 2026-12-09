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

(à remplir pendant l'implémentation)
