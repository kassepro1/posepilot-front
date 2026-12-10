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

Décidés pendant l'implémentation (2026-12-10), sans changement de contrat :

1. **Une vue commune** `components/AvailabilityView` (comme `ArtisanProfileView` en 006) ; les deux pages ne
   font que choisir l'identifiant (`:id` ou `Me.artisanId`). `WriteError` regroupe les trois refus d'une
   écriture (`STALE_VERSION` → « Recharger », `UNAVAILABILITY_CONFLICT` → `ConflictNotice`, sinon `detail`).
2. **`conflicts` porté par `ApiError`** (`conflicts: Conflict[]`, vide hors conflit), comme `errors` ; `Conflict`
   et `DayOfWeek` dans `shared/api/types.ts`.
3. **Montés dans `shared/ui`** parce qu'ils servent désormais deux fois : `oneYearAfter` (`today.ts`, réexporté
   par `interventions/validation.ts`) et `visuallyHidden` (repris de `QuoteLinesEditor`).
4. **Nom de l'artisan côté magasin** : E16 (même clé de cache que la fiche, `select` du nom) pour le lien
   « ← Atelier Martin » et le titre de l'onglet ; la vue de l'intervenant ne l'appelle pas.
5. **Version partagée** (contrat §5.1) : seul E33 vérifie et incrémente la `version` (précision de l'orchestrateur du
   2026-12-10 : E34 et E35 n'en prennent pas) ; après E33, la fiche (E16) est invalidée.
6. **Menu de l'`ARTISAN`** : « Mes rendez-vous », « Mes disponibilités », « Mon profil ». Lien « Disponibilités »
   de la fiche : vue du magasin seulement (`own` faux), à côté de « Modifier ».
7. **Confirmation du retrait** : un encadré au-dessus de la liste (une seule action par ligne de table, AGENTS §4),
   fermé de lui-même quand l'absence n'est plus dans la liste relue (leçon L3).
8. **AC-70** : `OUTSIDE_AVAILABILITY` rejoint `SLOT_HELD` et `ARTISAN_UNAVAILABLE` dans la relecture de E5 après
   un refus de E4. « Hold libéré comme pour tout refus (002) » : refus de E8 → artisan vidé, aucun hold tenu
   (comportement 002, prouvé à nouveau) ; refus de E4 → saisie conservée, le hold suit la politique de
   déblocage 002 (changement, fermeture, départ ; sinon expiration).
9. **Libellés des champs** : « Du », « Au », « Demi-journées » (Journées entières, Matin, Après-midi),
   « Motif (facultatif) ». Motif vide envoyé `null` ; espaces des bords retirés.
10. **Précisions de l'orchestrateur (2026-12-10, contrat inchangé)** : `DATE_IN_PAST` sous « Du » ; `DATE_TOO_FAR`
    (« du » ou « au » au-delà d'un an) sous les deux dates ; `conflicts` limité à 20, le `detail` donnant le total réel
    s'affiche tel quel au-dessus de la liste (test AC-67 à 20 entrées).
