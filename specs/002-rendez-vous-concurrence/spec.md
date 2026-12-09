# Spec 002 — Rendez-vous par demi-journée et concurrence (front)

Statut : **à coder** — décisions prises par Momar le 2026-12-09 (dont les conventions de code :
code en anglais, table de traduction unique) ; elles ne se rediscutent pas.
Plan : [plan.md](plan.md) · Tâches : [tasks.md](tasks.md) · Suivi : [tracking.md](tracking.md) ·
Contrat (version 2, copie) : [docs/contrat-api.md](../../docs/contrat-api.md)

## Besoin

Plusieurs collaborateurs planifient en même temps. L'écran doit : planifier par demi-journée,
dire clairement quand l'intervention a changé entre-temps, réserver le créneau le temps du
choix, ne jamais envoyer deux fois la même action, retrouver une intervention par texte ou
par dates, et signaler une saisie invalide sous le champ avant même l'aller-retour serveur.

**Le front ne remplace jamais la règle serveur.** Sa validation n'est que de l'ergonomie :
elle évite un aller-retour, elle ne décide de rien. Toute requête valide localement peut être
refusée par l'API, et ce refus s'affiche tel quel. Une règle absente du front reste appliquée
par l'API ; une règle du front absente de l'API est un défaut à corriger côté front.

## Périmètre

Dans la spec : créneau dans la liste, le détail et le formulaire de planification ; `version`
et message « modifiée entre-temps » ; holds (pose, libération, créneau tenu par un autre) ;
anti double soumission ; recherche `q` temporisée ; filtres `dateFrom` / `dateTo` ; validation
locale et erreurs serveur sous le champ ; valeurs de `Trade` en anglais, traduites par une
table unique.

Hors spec : compte à rebours ou renouvellement automatique d'un hold, mise à jour en temps
réel, bibliothèque de formulaires ou de debounce (aucune dépendance ajoutée).

## Ce qui change dans la spec 001

Les critères de la 001 restent vrais ; leurs tests sont **adaptés** au contrat version 2
(réponses simulées avec `slot` et `version`, corps de requête complétés) et gardent leur numéro :

- AC-09 : `available-artisans` part quand la date **et** le créneau sont choisis (AC-16).
- AC-07, AC-09 : les corps de E3 et E4 portent `version` (AC-17), celui de E4 porte `slot`.
- AC-12 : la validation locale s'ajoute à `required` (AC-26) ; les erreurs serveur restent affichées.
- AC-01, AC-11, AC-12 : les métiers reçus et envoyés sont `KITCHEN`, `BATHROOM`, `CARPENTRY`,
  `FLOORING` ; l'écran affiche toujours leur libellé français (AC-29).

## Critères d'acceptation

Numérotation continue après la 001 (AC-01 à AC-14) : un numéro n'existe qu'une fois dans le dépôt.

### Créneaux

**AC-15 — Le créneau s'affiche.**
Given une intervention avec `scheduledDate: "2026-12-15"` et `slot: "MORNING"`, Then la liste
et le détail montrent la date suivie du libellé « matin » (`AFTERNOON` → « après-midi »).
Given `scheduledDate: null`, Then un tiret, sans libellé de créneau.

**AC-16 — Planifier sur une demi-journée.**
Given le formulaire de planification ouvert, Then il propose une date et un créneau (Matin,
Après-midi). When la date **et** le créneau sont choisis, Then
`GET .../available-artisans?date=<date>&slot=<slot>` part (pas avant) ; changer l'un des deux
relance l'appel et vide l'artisan choisi. When je valide, Then `POST .../schedule` part avec
`{"scheduledDate", "slot", "artisanId", "version"}`, `version` étant celle du détail affiché.

### Verrouillage optimiste

**AC-17 — La version accompagne chaque transition.**
Given le détail d'une intervention en `version: 4`, When je clique sur une action de statut,
Then `POST .../transitions` part avec `{"to": "<valeur>", "version": 4}`. Après rechargement
du détail, l'action suivante envoie la nouvelle version.

**AC-18 — « L'intervention a été modifiée entre-temps ».**
Given une réponse `409` de code `STALE_VERSION` à une transition ou à une planification, Then
le message « L'intervention a été modifiée entre-temps » s'affiche dans un élément
`role="alert"` avec un bouton « Recharger » ; aucune nouvelle tentative ne part seule. When
je clique sur « Recharger », Then `GET .../{id}` repart, le message disparaît et les actions
affichées sont celles du détail rechargé. Si le formulaire de planification est encore
proposé, la date, le créneau et l'artisan saisis sont conservés.

### Holds

**AC-19 — Le choix pose un hold.**
Given le formulaire ouvert, When la date, le créneau et l'artisan sont tous choisis, Then
après 300 ms `POST .../holds` part avec `{"artisanId", "scheduledDate", "slot"}`, et une
phrase discrète indique que le créneau est réservé jusqu'à l'heure de `expiresAt`. Aucun
hold n'est posé tant que l'un des trois manque.

**AC-20 — Le hold est libéré, sans rafale.**
Given un hold posé, When je change la date, le créneau ou l'artisan, Then
`DELETE .../holds/{holdId}` part pour l'ancien, puis, une fois le nouveau choix complet, un
nouveau `POST .../holds`. Given plusieurs changements en moins de 300 ms, Then **un seul**
`POST .../holds` part, pour le dernier choix. When je ferme le formulaire (« Fermer ») ou
quitte la page avec un hold posé, Then `DELETE .../holds/{holdId}` part.

**AC-21 — Le créneau est tenu par un autre.**
Given une réponse `409` (`SLOT_HELD` ou `ARTISAN_UNAVAILABLE`) à `POST .../holds`, Then son
`detail` s'affiche dans un élément `role="alert"`, l'artisan choisi est vidé et
`available-artisans` est redemandé. Given une réponse `409 SLOT_HELD` à la planification,
Then son `detail` s'affiche, le formulaire reste ouvert, la saisie est conservée et
`available-artisans` est redemandé. Given un hold expiré pendant la saisie, Then la
planification part quand même : c'est l'API qui dit si le créneau est encore libre.

### Debounce

**AC-22 — Aucune double soumission.**
Given un formulaire ou une action dont la requête est en cours, Then son bouton est désactivé
et un second clic, un double-clic ou la touche Entrée n'envoie **aucune** autre requête :
planification, changement de statut (toutes les actions de statut sont désactivées ensemble)
et création d'un artisan.

**AC-23 — Recherche texte temporisée.**
Given la liste, When je tape dans « Rechercher » (référence ou client), Then aucun appel ne
part pendant la frappe ; 300 ms après la dernière touche, **un** appel part avec `q`, l'URL
porte `q` et la page revient à 0. Given une URL qui porte `q`, Then le champ est prérempli et
le filtre appliqué à l'ouverture. Given un texte vide ou fait d'espaces, Then `q` disparaît de
l'URL et de l'appel. Le champ n'accepte pas plus de 100 caractères ; un `q` d'URL plus long
est écarté par la liste blanche.

### Filtres par date

**AC-24 — Filtres « Du » et « Au ».**
Given la liste, When je choisis une date « Du » ou « Au », Then l'appel part avec `dateFrom`
ou `dateTo`, l'URL porte les mêmes paramètres et la page revient à 0. Given une URL qui les
porte, Then ils sont appliqués à l'ouverture. Given une valeur d'URL qui n'est pas une date
réelle au format `YYYY-MM-DD` (`abc`, `2026-02-31`, `2026-1-5`), Then elle n'est ni affichée
ni envoyée à l'API.

**AC-25 — « Du » après « Au ».**
Given `dateFrom` postérieure à `dateTo` (par saisie ou par l'URL), Then un message s'affiche
sous le champ « Au », relié au champ par `aria-describedby`, le champ porte
`aria-invalid="true"`, et **aucun** appel à la liste ne part tant que l'intervalle est
invalide. Corriger l'une des deux dates relance l'appel.

### Validations

**AC-26 — Validation locale d'un artisan.**
Given le formulaire d'artisan, When je valide avec un nom vide, un nom d'un seul caractère
(espaces aux bords ignorés), un nom de plus de 100 caractères, un métier non choisi ou un
téléphone qui n'est pas fait de 10 chiffres commençant par `0`, Then un message en français
s'affiche **sous chaque champ fautif**, le champ porte `aria-invalid="true"` et
`aria-describedby` pointe sur son message, et **aucun** `POST` ne part. Given un formulaire
valide, Then le `POST` part.

**AC-27 — Validation locale de la planification.**
Given le formulaire de planification, When je valide sans date, sans créneau ou sans artisan,
ou avec une date passée ou à plus d'un an, Then un message s'affiche sous le champ fautif
(mêmes attributs ARIA) et aucun `POST .../schedule` ne part.

**AC-28 — L'erreur du serveur s'affiche sous le champ, et elle a le dernier mot.**
Given un formulaire valide localement et une réponse `400 VALIDATION_ERROR`, Then chaque
entrée d'`errors` s'affiche sous le champ de même nom (artisan : `name`, `trade`, `phone` ;
planification : `scheduledDate`, `slot`, `artisanId` ; filtres : `q`, `dateFrom`, `dateTo`),
avec `aria-invalid` et `aria-describedby`. Given une réponse `400` de code `DATE_IN_PAST` ou
`DATE_TOO_FAR`, Then son `detail` s'affiche sous le champ date. Une saisie que le front juge
valide et que l'API refuse n'est jamais présentée comme acceptée.

### Conventions de code

**AC-29 — Métiers en anglais dans le code, en français à l'écran.**
Given l'API renvoie `trade: "KITCHEN"`, `"BATHROOM"`, `"CARPENTRY"` ou `"FLOORING"`, Then la
liste des interventions, le détail et l'écran artisans affichent « Cuisine », « Salle de
bain », « Menuiserie », « Revêtement de sol ». When je crée un artisan en choisissant
« Cuisine », Then `POST /api/v1/artisans` part avec `trade: "KITCHEN"`. Tous les libellés
français d'une valeur du contrat (métier, statut, action de statut, créneau) viennent de
`src/shared/ui/labels.ts`, table de traduction unique ; `bash scripts/check-harness.sh` ne
trouve plus aucune ancienne valeur (`CUISINE`…) dans `src/`.

## Exigences non fonctionnelles

- Aucune règle métier côté front : il n'embarque toujours ni transitions, ni disponibilité.
  Les seules règles recopiées sont les formats du contrat §3 (E7, bornes de date), pour l'ergonomie.
- Aucune dépendance ajoutée ; `fetch` reste appelé par `shared/api/client.ts` seulement.
- Règles d'interface d'[AGENTS.md](../../AGENTS.md) §4 respectées : pas de nouveau motif
  (le créneau est un `<select>`, le message « modifiée entre-temps » une alerte existante).
- `npm run lint`, `npm run typecheck`, `npm test` et `npm run build` verts.
- Chaque `AC-xx` est cité par au moins un test (`scripts/check-harness.sh`).
