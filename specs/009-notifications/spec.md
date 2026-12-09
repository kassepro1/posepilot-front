# Spec 009 — Notifications (front)

Statut : **à faire** — périmètre et choix arrêtés par Momar le 2026-12-09 ; ils ne se
rediscutent pas.
Plan : [plan.md](plan.md) · Tâches : [tasks.md](tasks.md) · Suivi : [tracking.md](tracking.md) ·
Contrat (version 3, copie) : [docs/contrat-api.md](../../docs/contrat-api.md) §2 (`Notification`), §3.6, §8.4

Pendant côté API : `../posepilot-api/specs/009-evenements-notifications/` (Kafka et l'outbox
sont entièrement côté API : le front ne voit que E36 à E38).

## Besoin

Chacun voit, dans la barre, qu'il s'est passé quelque chose qui le concerne (un devis
accepté, un rendez-vous fixé, un dossier validé), ouvre la liste, et va à l'objet concerné.

## Périmètre

Dans la spec : pastille des non lues dans la barre ; écran « Notifications » ; marquer comme
lue ; lien vers l'intervention, le devis ou la fiche.

Hors spec : temps réel (WebSocket, SSE), notifications du navigateur, préférences, suppression.

## Ce qui change dans les specs précédentes

- AC-38 : la barre gagne, pour tout utilisateur connecté, l'accès aux notifications.

## Critères d'acceptation

Numérotation continue après la 008 (AC-65 à AC-70).

**AC-71 — La pastille.**
Given une session, Then la barre montre un lien « Notifications » avec le nombre renvoyé par
`GET /notifications/unread-count` (rien si 0 ; nom accessible « Notifications, 3 non lues »).
Le nombre est redemandé toutes les 30 secondes tant que l'onglet est visible, et pas quand
il est masqué. Une erreur de cet appel n'affiche rien et ne casse pas la barre ; un `401`
suit la règle commune (AC-36).

**AC-72 — La liste.**
Given l'écran « Notifications », Then les notifications de E36, les plus récentes d'abord :
`message` tel que reçu (texte), date, et une marque visible **et** textuelle pour les non
lues ; pagination ; une case « Non lues seulement » envoie `unreadOnly=true`. Chargement,
vide (« Aucune notification. »), erreur traités.

**AC-73 — Lire, aller voir.**
Given une notification non lue, When je l'ouvre, Then `POST /notifications/{id}/read` part
une fois, la pastille est redemandée, et je suis conduit vers l'objet : le devis si `quoteId`
est renseigné, sinon l'intervention si `interventionId`, sinon la fiche si `artisanId`, sinon
je reste sur la liste. Ouvrir une notification déjà lue n'envoie pas de requête de lecture.

**AC-74 — Robuste et sûr.**
Given un `message` contenant du HTML, Then il s'affiche comme du texte. Given un `type` que
le front ne connaît pas (événement ajouté plus tard côté API), Then la notification s'affiche
normalement avec son message : aucun traitement ne dépend d'une liste fermée de types.

## Exigences non fonctionnelles

- Aucune dépendance ajoutée (`refetchInterval` de TanStack Query).
- Le front ne déduit aucun destinataire : il affiche ce que E36 renvoie.
- Chaque `AC-xx` est cité par au moins un test (`scripts/check-harness.sh`).
