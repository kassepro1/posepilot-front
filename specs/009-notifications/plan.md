# Plan 009 — Notifications (front)

Spec : [spec.md](spec.md) · Tâches : [tasks.md](tasks.md) · Suivi : [tracking.md](tracking.md) ·
Contrat : [docs/contrat-api.md](../../docs/contrat-api.md) (version 3, copie du back : ne pas la modifier ici)

Conventions imposées (rappel, [AGENTS.md](../../AGENTS.md)) : code en anglais, libellés par
`labels.ts` ; aucune logique métier ni décision de droit dans le front ; validation locale =
ergonomie ; Material UI seul ; aucune dépendance à ajouter.

## 1. Fichiers touchés

```
src/
├── features/notifications/ (NOUVEAU)
│   ├── api.ts (E36, E37, E38 ; useUnreadCount avec refetchInterval 30 000, refetchIntervalInBackground false) · types.ts
│   ├── target.ts          notification → chemin (quoteId > interventionId > artisanId) : table d'affichage
│   ├── components/        NotificationList · UnreadBadge
│   └── pages/             NotificationsPage
├── app/Layout.tsx         lien + UnreadBadge
└── app/routes.tsx         /notifications
```

`type` est typé `string` côté front (pas une union fermée) : le contrat §8.3 permet d'ajouter
des types sans rupture. Pas de table de libellés par type : le `message` suffit.

## 2. Règles d'écran

- Après E38 : invalider les clés `notifications` et `unread-count`.
- L'ordre du lien (`target.ts`) est de l'affichage ; l'accès à la cible reste décidé par l'API
  (un `404` s'affiche comme partout).
- `UnreadBadge` : erreur silencieuse (`throwOnError: false`, rien rendu).

## 3. Tests

| AC | Où |
|---|---|
| AC-71 | `app/Layout.test.tsx` (horloge simulée de Vitest pour l'intervalle ; `document.visibilityState`) |
| AC-72, AC-73, AC-74 | `NotificationsPage.test.tsx`, `target.test.ts` |

## 4. Décisions et limites assumées

- **Interrogation périodique (30 s)**, pas de temps réel : suffisant pour la démonstration,
  sans nouvelle surface (ni WebSocket, ni `connect-src` en plus).
- Marquer comme lue à l'ouverture, pas au survol ; pas de « tout marquer comme lu ».

### Écarts au plan

(à remplir pendant l'implémentation)
