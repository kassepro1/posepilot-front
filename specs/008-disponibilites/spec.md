# Spec 008 — Disponibilités et indisponibilités des intervenants (front)

Statut : **à faire** — périmètre et choix arrêtés par Momar le 2026-12-09 ; ils ne se
rediscutent pas.
Plan : [plan.md](plan.md) · Tâches : [tasks.md](tasks.md) · Suivi : [tracking.md](tracking.md) ·
Contrat (version 3, copie) : [docs/contrat-api.md](../../docs/contrat-api.md) §2 (`Availability`), §3.5, §4 (`conflicts`), §5.5

Pendant côté API : `../posepilot-api/specs/008-disponibilites/`. Dépend de la
[spec 006](../006-intervenants-onboarding/spec.md).

## Besoin

L'intervenant (ou le magasin pour lui) coche les demi-journées où il travaille chaque
semaine et déclare ses absences. Quand une absence tombe sur un rendez-vous déjà pris,
l'écran dit lesquels, et ne propose pas de passer outre : l'API ne le permet à personne.

## Périmètre

Dans la spec : écran « Disponibilités » (modèle hebdomadaire, liste et formulaire des
indisponibilités) pour l'intervenant et, depuis la fiche d'un artisan, pour le magasin ;
affichage du conflit ; affichage du refus `OUTSIDE_AVAILABILITY` à la planification.

Hors spec : vue planning (spec 010) ; forcer ; replanifier depuis cet écran.

## Ce qui change dans les specs précédentes

- AC-21 : `409 OUTSIDE_AVAILABILITY` rejoint les refus affichés avec saisie conservée (AC-70).
- AC-38 : la navigation de l'`ARTISAN` gagne « Mes disponibilités ».

## Critères d'acceptation

Numérotation continue après la 007 (AC-57 à AC-64).

**AC-65 — Le modèle hebdomadaire.**
Given `GET /artisans/{id}/availability`, Then une grille de 7 jours × 2 demi-journées en
cases à cocher, chacune avec un nom accessible (« Lundi matin »), cochée si `weekly` la
porte. When je coche ou décoche puis « Enregistrer », Then `PUT …/availability/weekly` part
une fois avec la liste des cases cochées et `version`. `409 STALE_VERSION` : « modifiées
entre-temps » + « Recharger », saisie non envoyée de nouveau.

**AC-66 — Déclarer une indisponibilité.**
Given le formulaire (du, au, « Journées entières » / « Matin » / « Après-midi », motif
facultatif), When « du » est vide ou passé, « au » avant « du », la période au-delà d'un an,
ou le motif de plus de 200 caractères, Then un message sous le champ et aucune requête. When
la saisie est valide, Then `POST …/unavailabilities` part une fois (`slot: null` pour les
journées entières) et la liste se met à jour. `400 DATE_IN_PAST` ou `DATE_TOO_FAR` : sous le
champ « du » ; `errors[]` : sous leurs champs.

**AC-67 — Un conflit se montre, il ne se contourne pas.**
Given `409 UNAVAILABILITY_CONFLICT` avec `conflicts`, Then l'écran affiche le `detail` et la
liste des rendez-vous concernés (référence en lien vers l'intervention, date, créneau), la
saisie est conservée, et **aucun** bouton « Forcer », « Ignorer » ou équivalent n'existe ; un
texte indique de déplanifier ou replanifier ces rendez-vous d'abord. Même affichage pour un
conflit sur le modèle hebdomadaire (AC-65).

**AC-68 — Lister et retirer.**
Given `unavailabilities`, Then une liste (période, créneau ou « journées entières », motif).
When « Retirer » puis confirmation dans la page, Then `DELETE …/unavailabilities/{id}` part
une fois et la liste se met à jour ; un `204` sur une ligne déjà retirée ne montre pas d'erreur.

**AC-69 — Chacun arrive sur ses disponibilités.**
Given un `ARTISAN` lié, Then « Mes disponibilités » ouvre l'écran pour `Me.artisanId` ; sans
fiche liée, Then l'invitation à saisir son code (lien vers « Mon profil »). Given un
utilisateur du magasin, Then la fiche d'un artisan porte un lien « Disponibilités » vers le
même écran pour cet artisan. `404` : écran « introuvable ».

**AC-70 — Planifier hors disponibilités : le refus s'affiche.**
Given le formulaire de planification et un `409 OUTSIDE_AVAILABILITY`, Then le `detail`
s'affiche, la saisie est conservée, le hold éventuel est libéré comme pour tout refus (002).
`DayOfWeek` a sa table de libellés complète.

## Exigences non fonctionnelles

- Le front ne calcule aucune disponibilité : il n'affiche pas « libre » ou « pris » de lui-même.
- Chaque `AC-xx` est cité par au moins un test (`scripts/check-harness.sh`).
