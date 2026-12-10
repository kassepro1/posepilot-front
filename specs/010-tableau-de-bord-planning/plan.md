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

1. **Composants regroupés** : `dashboard/components/` = `Figures` (liste `dl` des nombres, sert aux statuts et aux devis) et
   `WorkloadTable` ; `planning/components/` = `PlanningTable`, `PlanningCell`, `PlanningLegend` et `slotTones.ts`. La
   navigation de semaine vit dans `PlanningPage` (trois boutons et un filtre : un composant de plus n'apportait rien).
2. **Teintes sans changement de `theme.ts`** : les quatre états utilisent des couleurs déjà au thème (`divider`,
   `primary.main`, `primary.light`, `grey.100`) ; bordure pointillée pour « Réservé ». Aucune couleur nouvelle, l'orange reste
   réservé à « À planifier ».
3. **`badgeTones.ts` inchangé** : les statuts du tableau de bord réutilisent `StatusBadge` tel quel.
4. **Pas de `app/routes.test.tsx`** : l'accueil selon le rôle est prouvé dans `Layout.test.tsx` (où vivaient déjà les tests
   d'accueil) et `navigation.test.ts`.
5. **« Mon planning »** à l'adresse `/my/planning` (comme les autres écrans de l'intervenant), même composant (`mine`) ;
   aucune comparaison de rôle.
6. **Retour du détail d'une intervention** : il lisait la première entrée du menu, devenue « Tableau de bord » ; il cherche
   désormais l'entrée de la liste des interventions par son adresse (régression vue par AC-20).
7. **Barre supérieure** : `flexWrap` sur la barre et le menu ; à 375 px, six entrées débordaient la page (AC-79 « sans
   casser la page »). Sur grand écran, rien ne change.
8. **`isRealDate`** monte dans `shared/ui/urlParams.ts` (servait aux interventions, sert au planning).
