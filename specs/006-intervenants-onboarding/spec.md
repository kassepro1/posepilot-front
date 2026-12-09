# Spec 006 — Intervenants : type, SIRET, onboarding et espace intervenant (front)

Statut : **à faire** — périmètre et choix arrêtés par Momar le 2026-12-09 ; ils ne se
rediscutent pas.
Plan : [plan.md](plan.md) · Tâches : [tasks.md](tasks.md) · Suivi : [tracking.md](tracking.md) ·
Contrat (version 3, copie) : [docs/contrat-api.md](../../docs/contrat-api.md) §2 (`Artisan`, `ArtisanProfile`, `Invitation`), §3.2, §6.5, §6.6

Pendant côté API : `../posepilot-api/specs/006-intervenants-onboarding/`. Dépend de la
[spec 004](../004-securite-roles/spec.md).

## Besoin

Le magasin invite un intervenant (employé ou auto-entrepreneur), lui remet un code, suit son
dossier et le valide ou le refuse avec un motif. L'intervenant, depuis son espace, lie son
compte, complète son profil, déclare ses pièces, soumet son dossier, et retrouve ses
rendez-vous.

## Périmètre

Dans la spec : formulaire d'invitation (métiers, type d'engagement, SIRET) ; table des
artisans (métiers, type, statut d'onboarding) ; fiche d'un artisan côté magasin (dossier,
valider, refuser, code d'invitation) ; espace intervenant : « Mon profil » (lien du compte,
profil, pièces, soumission) et « Mes rendez-vous ».

Hors spec : téléversement de fichiers (le contrat ne porte que des métadonnées) ;
disponibilités (spec 008) ; création du compte Keycloak.

## Ce qui change dans les specs précédentes

- AC-11, AC-12, AC-25, AC-29 : `trade` devient `trades` (liste) dans les types, les réponses
  simulées, la table et le formulaire des artisans ; le formulaire porte le type et le SIRET.
- AC-38 : la navigation de l'`ARTISAN` devient « Mes rendez-vous » et « Mon profil ».

## Critères d'acceptation

Numérotation continue après la 005 (AC-43 à AC-48).

**AC-49 — Inviter un intervenant : métiers, type, SIRET.**
Given le formulaire, Then : métiers en cases à cocher (une au moins), type d'engagement
(« Employé », « Auto-entrepreneur »), et un champ SIRET **affiché seulement** pour
« Auto-entrepreneur ». When je valide sans métier, ou auto-entrepreneur avec un SIRET vide,
de 13 chiffres, avec des lettres, ou de clé fausse (`81234567600018`), Then un message sous
le champ et aucune requête ; les espaces saisis dans le SIRET sont retirés avant contrôle et
envoi. When je repasse à « Employé », Then le champ disparaît et `siret` n'est **pas** envoyé.
When la saisie est valide, Then `POST /artisans` part une fois avec `name`, `trades`, `phone`,
`engagementType` et `siret` (ou `null`). `400` avec `errors[]` : sous les champs ;
`409 SIRET_ALREADY_USED` : `detail` sous le champ SIRET.

**AC-50 — La table des artisans dit où en est chacun.**
Given la liste, Then chaque ligne montre nom, métiers (libellés français), type, téléphone,
et le statut d'onboarding en badge avec libellé (« Invité », « Pièces attendues », « À
contrôler », « Validé », « Refusé »), jamais par la seule couleur. Un filtre « Statut »
envoie `onboardingStatus`. Le nom mène à la fiche.

**AC-51 — Remettre un code d'invitation.**
Given une fiche dont `allowedActions` contient `INVITE`, When je clique « Générer un code
d'invitation », Then `POST /artisans/{id}/invitation` part, et le code s'affiche avec sa date
de fin et l'avertissement « Ce code ne s'affichera qu'une fois. ». Le code n'est écrit dans
aucun stockage ni dans l'URL ; quitter la page le fait disparaître. `409` : `detail` affiché.

**AC-52 — Contrôler un dossier : valider, refuser avec un motif.**
Given la fiche d'un artisan `UNDER_REVIEW` lue par un `STORE`, Then elle montre le profil, les
pièces (type, référence, expiration), ce qui manque (`missingRequirements`, en français), et
les seules actions de `allowedActions`. When « Valider », Then `POST …/onboarding/approve`
avec `version`. When « Refuser », Then un champ motif obligatoire (10 à 500 caractères,
contrôlé avant envoi, message sous le champ) puis `POST …/onboarding/reject`. `409
STALE_VERSION` : « La fiche a été modifiée entre-temps » et « Recharger » (motif de la 002) ;
`409 ONBOARDING_INCOMPLETE` ou `ONBOARDING_TRANSITION_NOT_ALLOWED` : `detail` affiché. Un
double clic n'envoie qu'une requête.

**AC-53 — Espace intervenant : lier son compte.**
Given un `ARTISAN` dont `Me.artisanId` vaut `null`, Then « Mon profil » montre un seul
formulaire : « Code d'invitation ». When je le valide, Then `POST /me/artisan-link` part ;
succès : `Me` est relu et le profil s'affiche ; `400 INVITATION_INVALID` : `detail` sous le
champ ; `409 ACCOUNT_ALREADY_LINKED` : `detail` affiché.

**AC-54 — Espace intervenant : compléter et soumettre son dossier.**
Given mon profil `DOCUMENTS_PENDING`, Then je vois mon statut, ce qui manque, et, parce que
`allowedActions` contient `EDIT`, le formulaire du profil (mêmes champs et contrôles que
AC-49) et celui des pièces : par type attendu, une référence et une date d'expiration
(obligatoire et future pour une assurance : contrôlée avant envoi). Enregistrer une pièce
envoie `PUT …/documents/{type}` avec `version` ; la retirer, `DELETE` avec `version`. When
`allowedActions` contient `SUBMIT` et que je clique « Soumettre mon dossier », Then
`POST …/onboarding/submit`. Given mon profil `UNDER_REVIEW` ou `ACTIVE`
(`allowedActions: []`), Then tout est en lecture seule. Given `REJECTED`, Then le motif du
refus est affiché en tête.

**AC-55 — Espace intervenant : mes rendez-vous.**
Given un `ARTISAN`, Then « Mes rendez-vous » liste E1 avec `sort=SCHEDULED_ASC` et
`dateFrom` = aujourd'hui (date, créneau, référence, client, adresse, statut). Le détail
propose « Démarrer » ou « Terminer » selon `allowedTransitions` (AC-39), rien d'autre.

**AC-56 — Rien n'est proposé que l'API n'ait permis ; toute valeur a son libellé.**
Given une fiche dont `allowedActions` vaut `[]`, Then aucun bouton d'action n'est rendu, quel
que soit `Me.roles`. Given `labels.ts`, Then `EngagementType`, `OnboardingStatus`,
`DocumentType`, `Requirement` et `ArtisanAction` ont chacun leur table complète (une valeur
sans libellé ne compile pas). Given `404` sur une fiche, Then l'écran « introuvable ».

## Exigences non fonctionnelles

- La clé de Luhn du front est une aide à la saisie (fonction pure, exemples du contrat §6.6) ;
  l'API reste l'autorité.
- Aucun `<input type="file">` : rien n'est téléversé.
- Chaque `AC-xx` est cité par au moins un test (`scripts/check-harness.sh`).
