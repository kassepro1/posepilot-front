# Plan 010 — Tableau de bord et planning des intervenants (front)

Spec : [spec.md](spec.md) · Tâches : [tasks.md](tasks.md) · Suivi : [tracking.md](tracking.md) ·
Contrat : [docs/contrat-api.md](../../docs/contrat-api.md) (version 3, copie du back : ne pas la modifier ici)

Conventions imposées (rappel, [AGENTS.md](../../AGENTS.md)) : code en anglais, libellés par
`labels.ts` ; aucune logique métier ni décision de droit dans le front ; validation locale =
ergonomie ; Material UI seul ; aucune dépendance à ajouter.

## 1. Fichiers touchés

```
src/
├── features/dashboard/ (NOUVEAU)
│   ├── api.ts · types.ts
│   ├── components/   StatusCounts · QuoteStats · WorkloadList
│   └── pages/        DashboardPage
├── features/planning/ (NOUVEAU)
│   ├── api.ts · types.ts · planningParams.ts (weekStart : lundi valide, trade : enum — liste blanche)
│   ├── components/   PlanningTable · PlanningCell · WeekNavigator · PlanningLegend
│   └── pages/        PlanningPage (sert « Planning » et « Mon planning »)
├── shared/ui/        labels.ts (+ SLOT_STATE_LABELS) · format.ts (+ formatPercent, formatWeek) · badgeTones.ts
├── shared/auth/navigation.ts   + Tableau de bord, Planning, Mon planning ; ordre = accueil
├── app/theme.ts      teintes des états (par le thème : pas de couleur en dur ailleurs)
└── app/routes.tsx    /dashboard, /planning ; index → première entrée de la navigation
```

## 2. Règles d'écran

- **Aucun calcul d'indicateur.** `formatPercent(0.75)` → « 75 % » est du formatage ;
  `occupiedSlots / availableSlots` ne sert qu'à la longueur de la barre (présentation), et
  l'écran écrit les deux nombres reçus, jamais un taux qu'il aurait calculé.
- **Navigation de semaine** : `weekStart ± 7 jours` est une manipulation de paramètre d'URL
  (comme `page ± 1`) ; « Cette semaine » retire le paramètre et laisse l'API choisir.
- **Cellule** : rendu par `state` (`Record<SlotState, …>`), pas par l'examen des autres champs.
- **Accueil** : `navigation(me.roles)[0]` ; une seule table décide du menu et de l'accueil.
- Pas de cartes en mosaïque (règle d'interface §4) : titres, nombres en chiffres tabulaires, filets.

## 3. Tests

| AC | Où |
|---|---|
| AC-75, AC-76 | `DashboardPage.test.tsx`, `shared/ui/format.test.ts` |
| AC-77, AC-78, AC-79 | `PlanningPage.test.tsx`, `planningParams.test.ts`, `app/a11y.test.tsx` |
| AC-80 | `app/routes.test.tsx`, `navigation.test.ts` |

Réponses simulées : les exemples `Dashboard` et `Planning` du contrat §2, complétés à 14
cellules. AC-75 comprend une réponse volontairement incohérente (somme des statuts ≠ total
attendu) pour prouver que rien n'est recalculé.

## 4. Décisions et limites assumées

- **« À planifier cette semaine »** est rendu par deux indicateurs de l'API (« Prêtes à
  planifier », « Rendez-vous cette semaine ») : voir le plan 010 de l'API, §6 — à valider par Momar.
- Pas de bibliothèque de graphiques ni de calendrier.
- Le planning est en lecture : pour planifier, on ouvre l'intervention.

### Écarts au plan

(à remplir pendant l'implémentation)
