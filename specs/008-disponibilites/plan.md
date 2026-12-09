# Plan 008 — Disponibilités et indisponibilités des intervenants (front)

Spec : [spec.md](spec.md) · Tâches : [tasks.md](tasks.md) · Suivi : [tracking.md](tracking.md) ·
Contrat : [docs/contrat-api.md](../../docs/contrat-api.md) (version 3, copie du back : ne pas la modifier ici)

Conventions imposées (rappel, [AGENTS.md](../../AGENTS.md)) : code en anglais, libellés par
`labels.ts` ; aucune logique métier ni décision de droit dans le front ; validation locale =
ergonomie ; Material UI seul ; aucune dépendance à ajouter.

## 1. Fichiers touchés

```
src/
├── features/availability/ (NOUVEAU)
│   ├── api.ts · types.ts · validation.ts
│   ├── components/   WeeklyGrid · UnavailabilityForm · UnavailabilityList · ConflictNotice
│   └── pages/        AvailabilityPage (paramètre :id) · MyAvailabilityPage (→ Me.artisanId)
├── features/artisans/pages/ArtisanDetailPage.tsx   lien « Disponibilités »
├── shared/api/       types.ts (+ DayOfWeek, Availability) · ApiError / types (+ `conflicts` du ProblemDetail)
├── shared/ui/labels.ts          + DAY_LABELS
├── shared/auth/navigation.ts    ARTISAN : + Mes disponibilités
└── app/routes.tsx               /artisans/:id/availability, /my/availability
```

## 2. Règles d'écran

- La grille envoie **toute** la liste (remplacement), avec la `version` lue.
- `ConflictNotice` lit `problem.conflicts` (champ d'extension du contrat §4) ; `isProblem` de
  `client.ts` laisse passer les champs en plus : vérifier le typage (`conflicts?: Conflict[]`).
- Le lien d'un conflit vers l'intervention est rendu pour tous : l'API cloisonne à l'ouverture.
- Validation locale : dates réelles, « du » ≥ aujourd'hui, « au » ≥ « du », ≤ aujourd'hui + 1 an,
  motif ≤ 200 — formats seulement ; la présence d'un rendez-vous n'est **jamais** testée ici.
- Confirmation du retrait : en deux temps dans la page.

## 3. Tests

| AC | Où |
|---|---|
| AC-65, AC-67, AC-68 | `AvailabilityPage.test.tsx` |
| AC-66 | `AvailabilityPage.test.tsx`, `validation.test.ts` |
| AC-69 | `MyAvailabilityPage.test.tsx`, `ArtisanDetailPage.test.tsx` |
| AC-70 | `InterventionDetailPage.test.tsx`, `labels` (compilation) |

AC-67 comprend une assertion négative : aucun bouton dont le nom contient « forcer » ou « ignorer ».

## 4. Décisions et limites assumées

- Pas de calendrier graphique pour les absences : deux champs date natifs (`<input type="date">`).
- Pas de bouton « replanifier » dans le conflit : des liens vers les interventions.

### Écarts au plan

(à remplir pendant l'implémentation)
