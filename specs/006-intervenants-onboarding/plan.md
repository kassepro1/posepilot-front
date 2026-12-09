# Plan 006 — Intervenants : type, SIRET, onboarding et espace intervenant (front)

Spec : [spec.md](spec.md) · Tâches : [tasks.md](tasks.md) · Suivi : [tracking.md](tracking.md) ·
Contrat : [docs/contrat-api.md](../../docs/contrat-api.md) (version 3, copie du back : ne pas la modifier ici)

Conventions imposées (rappel, [AGENTS.md](../../AGENTS.md)) : code en anglais, libellés par
`labels.ts` ; aucune logique métier ni décision de droit dans le front ; validation locale =
ergonomie ; Material UI seul ; aucune dépendance à ajouter.

## 1. Fichiers touchés

```
src/
├── features/artisans/
│   ├── api.ts            E6 (+ onboardingStatus) · E7 (nouveau corps) · E16 à E24
│   ├── types.ts          Artisan (trades…), ArtisanProfile, ArtisanDocument, Invitation, requêtes
│   ├── validation.ts     + isValidSiret (Luhn), normalizeSiret, règles du formulaire, du motif, des pièces
│   ├── components/       ArtisanForm (métiers, type, SIRET conditionnel ; sert l'invitation ET le profil) ·
│   │                     ArtisanTable · OnboardingBadge · DocumentsForm · MissingRequirements ·
│   │                     ReviewActions (valider, refuser + motif) · InvitationPanel · ClaimInvitationForm
│   └── pages/            ArtisansPage · ArtisanDetailPage (magasin) · MyProfilePage (intervenant)
├── features/interventions/pages/MyAppointmentsPage.tsx   liste préréglée (comme « Mes interventions » de la 005)
├── shared/api/types.ts   + EngagementType, OnboardingStatus, DocumentType, Requirement, ArtisanAction ; Artisan.trades
├── shared/ui/labels.ts   + cinq tables · badgeTones.ts (+ tons d'onboarding)
├── shared/auth/navigation.ts   ARTISAN : Mes rendez-vous, Mon profil
└── app/routes.tsx        /artisans/:id, /my/profile, /my/appointments
```

`ArtisanDetailPage` et `MyProfilePage` rendent la **même** fiche (`ArtisanProfileView`) : ce
qui diffère vient de `allowedActions`, pas du composant.

## 2. Règles d'écran

- **SIRET conditionnel** : c'est de l'ergonomie de formulaire (le champ n'a pas de sens pour
  un employé) ; la règle type ↔ SIRET reste celle de l'API, qui refuse le reste.
- **Actions** : `allowedActions.includes('APPROVE')` etc. Aucun `if (role === …)`.
- **Pièces attendues** : l'écran propose les types de pièce selon `engagementType` (table
  d'affichage dans `labels.ts` : auto-entrepreneur → assurance décennale ou RC pro, Kbis ou
  avis INSEE ; employé → contrat) ; ce qui **manque** vient de `missingRequirements`.
- **`version`** : toute écriture envoie celle de la fiche affichée ; chaque réponse `200` la
  remplace (la fiche renvoyée devient la donnée du cache).
- **Code d'invitation** : état local du composant, jamais dans le cache TanStack persistant,
  l'URL ou un stockage.
- **« Aujourd'hui »** pour `dateFrom` de « Mes rendez-vous » et pour « date future » : date
  locale du navigateur, comme en 002 ; l'API tranche.

## 3. Tests

| AC | Où |
|---|---|
| AC-49 | `ArtisansPage.test.tsx`, `validation.test.ts` (table de cas Luhn : exemples du contrat §6.6) |
| AC-50 | `ArtisansPage.test.tsx` |
| AC-51, AC-52, AC-56 | `ArtisanDetailPage.test.tsx` |
| AC-53, AC-54 | `MyProfilePage.test.tsx` |
| AC-55 | `MyAppointmentsPage.test.tsx` |

Tests existants : fixtures d'artisan en `trades` ; `ScheduleForm` affiche les métiers de
l'artisan proposé sans rien calculer.

## 4. Décisions et limites assumées

- **Pas de téléversement** (décision du contrat §6.5) : aucun champ fichier.
- Un seul composant de formulaire d'artisan pour l'invitation et le profil.
- Le refus se saisit dans la page (champ qui s'ouvre sous le bouton), pas dans une fenêtre.

### Écarts au plan

- **Navigation de l'ARTISAN** : « Mes rendez-vous » (`/my/appointments`) puis « Mon profil »
  (`/my/profile`) remplacent « Mes interventions » (`/interventions`). Les attentes d'AC-38 dans
  `navigation.test.ts`, `Layout.test.tsx` et E2E 1 changent en conséquence (exigé par la spec, pas un
  affaiblissement) ; pour plusieurs rôles, l'union garde ces entrées après celles du magasin.
- **Liste générale ouverte par un ARTISAN** (URL saisie) : E6 n'est plus appelé ni le filtre « Artisan »
  affiché, selon la même table que le menu (`useNavigation`) ; plus de `403` en console.
- **Code d'invitation hors de TanStack** : ni `data` ni `variables` de mutation (L15) ; la réponse de
  E23 va dans l'état local de la fiche, le code saisi pour E24 est lu par fermeture.
- **Partagés** : `StaleVersionNotice` déplacé dans `src/shared/ui/` (message en `children`) et
  `localToday`/`isoDate` dans `src/shared/ui/today.ts`, pour ne pas importer une feature depuis l'autre.
  `useLinkedArtisan` (dans `src/shared/auth/me.ts`) est la seule porte des features vers `Me.artisanId`,
  sans lire de rôle (AC-39).
- **`InterventionTable`** : variantes de colonnes (`all`, `oneCustomer`, `appointments`) à la place du
  booléen `showCustomer`.
- **`ScheduleForm`** n'affichait pas le métier de l'artisan proposé : rien à y changer.
- **Contrat** : aucune modification. Précisions de l'orchestrateur appliquées telles quelles : `SUBMIT`
  peut figurer avec des `missingRequirements` (le bouton reste, la liste s'affiche à côté, `409
  ONBOARDING_INCOMPLETE` s'affiche) ; E23 sans `Location` ; E24 `400 INVITATION_INVALID` sous le champ,
  `409 ACCOUNT_ALREADY_LINKED` en alerte.
