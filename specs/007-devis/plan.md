# Plan 007 — Devis (front)

Spec : [spec.md](spec.md) · Tâches : [tasks.md](tasks.md) · Suivi : [tracking.md](tracking.md) ·
Contrat : [docs/contrat-api.md](../../docs/contrat-api.md) (version 3, copie du back : ne pas la modifier ici)

Conventions imposées (rappel, [AGENTS.md](../../AGENTS.md)) : code en anglais, libellés par
`labels.ts` ; aucune logique métier ni décision de droit dans le front ; validation locale =
ergonomie ; Material UI seul ; aucune dépendance à ajouter.

## 1. Fichiers touchés

```
src/
├── features/quotes/ (NOUVEAU)
│   ├── api.ts · types.ts · listParams.ts
│   ├── validation.ts      règles de ligne ; parseEuros (« 19,90 » → 1990, par découpage de chaîne, sans flottant)
│   ├── components/        QuoteTable · QuoteLinesEditor · QuoteTotals (affiche la réponse) · QuoteDecision (confirmation en page)
│   └── pages/             QuotesPage · QuoteDetailPage (édition ou lecture selon allowedActions) · NewQuotePage · MyQuotesPage
├── features/interventions/components/   InterventionInfo (bloc Devis) · ScheduleForm rendu si `schedulable`
├── shared/api/types.ts    + QuoteStatus, VatRate, QuoteAction ; InterventionDetail (+ schedulable, quote)
├── shared/ui/             labels.ts (+ trois tables) · format.ts (+ formatCents) · badgeTones.ts
├── shared/auth/navigation.ts   + Devis, Mes devis
└── app/routes.tsx         /quotes, /quotes/:id, /interventions/:id/quotes/new, /my/quotes
```

## 2. Règles d'écran

- **Aucun total calculé.** `QuoteTotals` ne reçoit que des champs de `QuoteDetail`. L'éditeur
  de lignes n'affiche pas de sous-total tant que la ligne n'est pas revenue de l'API. Pour
  voir un total, on enregistre : c'est assumé (et dit à l'écran).
- **Saisie du prix** : champ texte numérique en euros ; `parseEuros` accepte « 19,9 »,
  « 19.90 », « 1 234,50 » et rend des centimes entiers en manipulant la chaîne
  (partie entière × 100 + partie décimale complétée) — conversion d'unité, pas un calcul de
  prix. `quantity` part telle que saisie (nombre à 2 décimales au plus).
- **Édition ou lecture** : `allowedActions.includes('EDIT')`. **Boutons** : `SEND`, `ACCEPT`, `REFUSE`.
- **Planifier** : `detail.schedulable` (remplace le test sur `allowedTransitions`, plus rien d'autre).
- **Confirmation** : état local en deux temps (bouton → encart de confirmation), pas de
  fenêtre de dialogue.
- `formatCents` : `Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })` sur
  `cents / 100` — affichage seulement ; tester les espaces insécables.

## 3. Tests

| AC | Où |
|---|---|
| AC-57, AC-64 | `QuotesPage.test.tsx`, `shared/ui/format.test.ts` |
| AC-58 | `NewQuotePage.test.tsx`, `validation.test.ts` (table de cas de `parseEuros`) |
| AC-59, AC-60, AC-61 | `QuoteDetailPage.test.tsx`, `MyQuotesPage.test.tsx` |
| AC-62, AC-63 | `InterventionDetailPage.test.tsx` |

Réponse simulée de référence : l'exemple `QuoteDetail` du contrat §2, recopié tel quel dans
`src/test/fixtures.ts`. Tests existants : les fixtures de détail reçoivent `schedulable`
(vrai là où le formulaire de planification était attendu) et `quote`.

## 4. Décisions et limites assumées

- **Pas d'aperçu des totaux avant enregistrement** : le prix d'un aperçu serait une seconde
  implémentation du calcul, donc une logique métier dans le front.
- Prix saisi en euros, envoyé en centimes.
- « Créer un devis » visible selon la navigation (affichage) ; l'API refuse si l'intervention
  ne s'y prête pas.

### Écarts au plan

(à remplir pendant l'implémentation)
