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

1. **`UnreadBadge` s'appelle `NotificationsLink`** : le composant est le lien de la barre, nombre compris (le nombre est
   dans son nom accessible). Une `listParams.ts` de plus (liste blanche de `unreadOnly` et `page`, comme les autres listes).
2. **Clés de cache** : `['notifications', 'list', …]` et `['notifications', 'unread-count']` ; après E38, une seule
   invalidation de `['notifications']` relit les deux.
3. **Arrêt de l'interrogation sur refus** : `refetchInterval` est une fonction qui rend `false` tant que la dernière
   réponse de E37 est un `4xx` (`429`, `403`, `404`) : le contrat §6.7 interdit de relancer une requête refusée, et
   l'interrogation en serait une. Elle reprend au prochain succès (une lecture relit E37). Un `5xx` ou une panne réseau
   ne sont pas des refus : l'interrogation continue. Rien n'est affiché dans les deux cas.
4. **Qui voit le lien** : une table `NOTIFIED` (rôle → booléen) dans `shared/auth/navigation.ts`, à côté du menu, et
   jamais un test de rôle dans un composant (AC-39) : les quatre rôles ont E36 à E38 (contrat §6.3) ; un compte sans
   rôle n'a que E10, donc ni lien ni appel (sinon un `403` toutes les 30 s).
5. **Écran** : une table (motif des autres listes) « Notification », « Reçue le », « État » ; le message couvre la
   ligne (un arrêt clavier). Lien vers la cible quand il y en a une ; sinon, non lue : bouton « sur place » (désactivé
   pendant la requête, une seule lecture) ; lue et sans cible : texte. Un refus de E38 affiche son `detail`.
6. **Accessibilité du nombre** : pas de région `aria-live` (elle réannoncerait le nombre à chaque interrogation) ; le
   nombre est dans le nom du lien, entendu quand on y arrive. Libellés dans `labels.ts` (`notificationsLinkLabel`).
