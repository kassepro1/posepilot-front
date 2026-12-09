# Spec 005 — Clients, création d'intervention et espace client (front)

Statut : **à coder** — périmètre et choix arrêtés par Momar le 2026-12-09 ; ils ne se
rediscutent pas.
Plan : [plan.md](plan.md) · Tâches : [tasks.md](tasks.md) · Suivi : [tracking.md](tracking.md) ·
Contrat (version 3, copie) : [docs/contrat-api.md](../../docs/contrat-api.md) §2 (`Customer`), §3.1 (E1, E11), §3.3

Pendant côté API : `../posepilot-api/specs/005-clients-interventions/`. Dépend de la
[spec 004](../004-securite-roles/spec.md).

## Besoin

Le magasin tient ses fiches clients et crée une intervention pour un client. Le client, lui,
ouvre son espace et suit ses interventions, sans rien pouvoir modifier.

## Périmètre

Dans la spec : écran « Clients » (liste, recherche, création, modification) ; écran « Nouvelle
intervention » ; espace client « Mes interventions » ; lien vers la fiche client depuis une
intervention ; entrées de navigation.

Hors spec : devis (spec 007) ; suppression d'un client ; modification d'une intervention.

## Ce qui change dans les specs précédentes

- AC-01, AC-06 : les réponses simulées portent `customerId`. AC-38 : la navigation gagne
  « Clients » (`ADMIN`, `STORE`) et « Mes interventions » (`CUSTOMER`).

## Critères d'acceptation

Numérotation continue après la 004 (AC-34 à AC-42).

**AC-43 — Lister et chercher les clients.**
Given l'écran « Clients », Then une table (nom, e-mail, téléphone, adresse ; tiret pour une
valeur `null`), paginée, et un champ de recherche qui envoie `q` après 300 ms de calme
(`useDebouncedValue`). Chargement, liste vide (« Aucun client. ») et erreur sont traités. Les
paramètres d'URL (`q`, `page`) passent par la liste blanche.

**AC-44 — Créer et modifier un client, avec validation visible.**
Given le formulaire client, When je valide avec un nom d'un caractère, un e-mail sans `@`, un
téléphone de 9 chiffres ou une adresse de 4 caractères, Then un message sous chaque champ
fautif (`aria-invalid`, `aria-describedby`) et **aucune requête**. When la saisie est valide,
Then `POST /customers` (ou `PUT /customers/{id}`) part une seule fois avec les quatre champs,
et la liste se rafraîchit. Given l'API qui répond `400` avec `errors[]`, Then chaque message
s'affiche sous son champ ; `409 EMAIL_ALREADY_USED`, Then le `detail` s'affiche sous le champ
e-mail ; la saisie est conservée.

**AC-45 — Créer une intervention.**
Given l'écran « Nouvelle intervention » (bouton sur la liste, pour qui a l'entrée), Then je
cherche un client (E12, recherche temporisée) et le choisis, l'adresse du chantier se
préremplit avec celle du client et reste modifiable, je choisis un métier. Sans client, avec
une adresse de moins de 5 caractères ou sans métier : message sous le champ, aucune requête.
When je valide, Then `POST /interventions` part une fois avec `customerId`, `address`,
`trade`, et j'arrive sur le détail de l'intervention créée (`Location` ou `id` de la réponse).
Erreurs de l'API affichées sous le champ (`errors[]`) ou en bloc (`404`).

**AC-46 — Espace client : mes interventions.**
Given un `CUSTOMER`, Then l'entrée « Mes interventions » ouvre la liste de E1 avec
`sort=SCHEDULED_ASC` (référence, métier, statut en badge, date et créneau, artisan), sans
filtre artisan ni bouton de création. Le détail s'ouvre et ne propose aucune action
(`allowedTransitions: []`). Given `404` sur un détail, Then l'écran « introuvable » habituel.

**AC-47 — De l'intervention à la fiche client.**
Given un détail d'intervention et un utilisateur dont la navigation contient « Clients »,
Then le nom du client est un lien vers sa fiche (`/customers/{customerId}`) ; sinon c'est du
texte. La fiche montre les coordonnées et les interventions du client (E1 avec `customerId`).

**AC-48 — Libellés et navigation.**
Given `navigation.ts`, Then « Clients » pour `ADMIN` et `STORE`, « Mes interventions » pour
`CUSTOMER`. Tout nom de client ou adresse contenant du HTML s'affiche comme du texte.

## Exigences non fonctionnelles

- Aucune dépendance ajoutée. Validation locale = formats du contrat §3.3, fonctions pures
  dans `features/customers/validation.ts`.
- Chaque `AC-xx` est cité par au moins un test (`scripts/check-harness.sh`).
