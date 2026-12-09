# Spec 001 — Écrans de pilotage

Statut : **à valider par Momar** (aucun code avant validation).
Plan et contrat : [plan.md](plan.md) · Tâches : [tasks.md](tasks.md) · Suivi : [tracking.md](tracking.md)

## Besoin

En magasin, un collaborateur pilote les prestations de pose confiées à des artisans
partenaires : voir où en sont les interventions, en planifier une avec un artisan
compétent et libre, faire avancer son statut, tenir la liste des artisans. Les règles
sont celles de l'API ; l'écran montre ce qu'elle autorise et ce qu'elle refuse.

## Périmètre

Trois écrans : liste des interventions ; détail d'une intervention (changement de
statut, historique et planification dans la même page) ; artisans (liste et création).
Hors spec : création d'intervention, authentification, relevé terrain et synthèse IA.

## Critères d'acceptation

**AC-01 — Liste des interventions.**
Given l'API renvoie une page d'interventions, When j'ouvre `/interventions`, Then chaque
ligne montre la référence, le client, le métier, le libellé français du statut, la date
planifiée et l'artisan (ou un tiret s'il n'y en a pas), et mène au détail.

**AC-02 — Filtres.**
Given la liste affichée, When je choisis un statut ou un artisan, Then l'appel part avec
`status` ou `artisanId`, l'URL de la page porte les mêmes paramètres, et la page revient
à 0. Given une URL qui porte déjà des filtres, Then ils sont appliqués à l'ouverture.

**AC-03 — Pagination.**
Given `totalPages: 2`, When je clique sur « Suivant », Then l'appel part avec `page=1` ;
« Précédent » est désactivé sur la première page et « Suivant » sur la dernière.

**AC-04 — États de la liste.**
Given l'appel en cours, Then un indicateur de chargement s'affiche. Given `content: []`,
Then un message « Aucune intervention ». Given une erreur, Then le `detail` du
`ProblemDetail` s'affiche dans un élément `role="alert"`.

**AC-05 — Détail.**
Given une intervention, When j'ouvre `/interventions/:id`, Then je vois ses informations
et son historique (depuis, vers, date) dans l'ordre reçu. Given un `404`, Then le
`detail` de l'erreur s'affiche.

**AC-06 — Les actions viennent de l'API.**
Given `allowedTransitions: ["IN_PROGRESS","TO_SCHEDULE","CANCELLED"]`, Then exactement
trois actions s'affichent, dans cet ordre. Given `allowedTransitions: []`, Then aucune.

**AC-07 — Changer de statut.**
Given une action affichée, When je clique dessus, Then `POST .../transitions` part avec
`{"to": "<valeur>"}` et le détail est rechargé. Given une réponse `409`, Then son
`detail` s'affiche et l'écran reste utilisable.

**AC-08 — Planifier ouvre le formulaire, dans la page.**
Given `SCHEDULED` dans `allowedTransitions`, Then l'action « Planifier » est l'action
dominante de la page ; When je clique dessus, Then le formulaire de planification
s'ouvre dans la page de détail (pas de changement de route) et aucun appel à
`.../transitions` ne part. Given `SCHEDULED` absent, Then ni l'action ni le formulaire
ne sont proposés.

**AC-09 — Planifier.**
Given le formulaire de planification ouvert, When je choisis une date, Then
`GET .../available-artisans?date=<date>` part et ses artisans alimentent la liste de
choix (message « Aucun artisan disponible » si elle est vide). When je valide, Then
`POST .../schedule` part avec `{"scheduledDate": "<date>", "artisanId": <id>}`, le
formulaire se ferme et le détail est rechargé (statut, artisan, date, historique).

**AC-10 — Refus de planification.**
Given une réponse `409` ou `400` à la planification, Then son `detail` s'affiche dans un
élément `role="alert"`, le formulaire reste ouvert, et la date et l'artisan saisis sont
conservés.

**AC-11 — Liste des artisans.**
Given l'API renvoie des artisans, When j'ouvre `/artisans`, Then chaque ligne montre le
nom, le libellé du métier, le téléphone et l'état actif ou inactif.

**AC-12 — Créer un artisan.**
Given le formulaire rempli, When je valide, Then `POST /api/v1/artisans` part avec
`name`, `trade` et `phone`, la liste est rechargée et le formulaire vidé. Given un
`400 VALIDATION_ERROR`, Then chaque message d'`errors` s'affiche près de son champ.

**AC-13 — Client d'API.**
Given une réponse non 2xx au format `application/problem+json`, Then le client lève une
`ApiError` qui porte `status`, `code`, `detail` et `errors`. Given une réponse d'erreur
qui n'est pas du JSON, Then une `ApiError` au message générique, sans exception de
lecture.

**AC-14 — Accessibilité de base.**
Given les formulaires et les filtres, Then chaque champ a un libellé associé (trouvable
par `getByLabelText`), les erreurs sont dans un élément `role="alert"`, et un statut est
toujours accompagné de son libellé texte. Tout élément interactif est atteignable au
clavier.

## Exigences non fonctionnelles

- Aucune règle métier côté front (voir plan §2).
- Les règles de design du plan §4 sont respectées (revue visuelle avec captures dans le
  suivi : elles ne sont pas toutes vérifiables par un test).
- `npm run lint`, `npm run typecheck`, `npm test` et `npm run build` verts.
- Chaque `AC-xx` est cité par au moins un test (`scripts/check-harness.sh`).
