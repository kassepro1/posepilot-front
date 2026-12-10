# Spec 010 — Tableau de bord et planning des intervenants (front)

Statut : **à coder** — périmètre et choix arrêtés par Momar le 2026-12-09 ; ils ne se
rediscutent pas. Codage commencé le 2026-12-10.
Plan : [plan.md](plan.md) · Tâches : [tasks.md](tasks.md) · Suivi : [tracking.md](tracking.md) ·
Contrat (version 3, copie) : [docs/contrat-api.md](../../docs/contrat-api.md) §2 (`Dashboard`, `Planning`), §3.7

Pendant côté API : `../posepilot-api/specs/010-tableau-de-bord-planning/`. Dépend des specs
[007](../007-devis/spec.md) et [008](../008-disponibilites/spec.md).

## Besoin

Le magasin ouvre l'outil sur un tableau de bord : où en sont les interventions, ce qui est
prêt à planifier, le taux d'acceptation des devis, la charge de chacun. Et il regarde le
planning de la semaine : qui est libre, réservé, occupé, absent, demi-journée par demi-journée.
L'intervenant y voit sa propre semaine. **Chaque chiffre affiché est celui de l'API.**

## Périmètre

Dans la spec : écran « Tableau de bord » ; écran « Planning » (semaine, navigation,
filtre métier) ; page d'accueil selon le rôle.

Hors spec : graphiques d'évolution ; glisser-déposer ; planifier depuis une cellule ; vue mois.

## Ce qui change dans les specs précédentes

- AC-38 : la navigation gagne « Tableau de bord » et « Planning » (`ADMIN`, `STORE`) et
  « Mon planning » (`ARTISAN`) ; l'accueil dépend du rôle (AC-80).

## Critères d'acceptation

Numérotation continue après la 009 (AC-71 à AC-74).

**AC-75 — Les indicateurs sont ceux de l'API.**
Given la réponse d'exemple du contrat (`Dashboard`), Then l'écran affiche : les cinq statuts
avec leur nombre et leur libellé (zéro compris) ; « Prêtes à planifier » : 2 ; « Rendez-vous
cette semaine » : 3, avec la semaine (« du 7 au 13 décembre 2026 ») ; devis envoyés, acceptés,
refusés, expirés ; « Taux d'acceptation » : « 75 % ». Given `acceptanceRate: null`, Then
« — » (ni « 0 % », ni « NaN »). Given une réponse aux nombres incohérents exprès, Then
l'écran les affiche tels quels : aucun total, aucun taux n'est recalculé.

**AC-76 — La charge par intervenant.**
Given `artisanWorkload`, Then une ligne par intervenant, dans l'ordre reçu : nom, « 3 / 10
demi-journées », et une barre dont le nom accessible reprend ce texte. Given
`availableSlots: 0`, Then « 0 / 0 » sans barre ni division.

**AC-77 — Le planning de la semaine.**
Given la réponse de E40, Then une table : une ligne par intervenant (nom, métiers), une
colonne par jour, deux cellules par jour (matin, après-midi), 14 par ligne, dans l'ordre
reçu. Chaque cellule porte son état par un **texte** (« Libre », « Réservé », « Occupé »,
« Absent ») et une teinte du thème, jamais la couleur seule ; une légende les rappelle. Les
boutons « Semaine précédente », « Semaine suivante » et « Cette semaine » changent le
paramètre `weekStart` de l'URL (lundi, liste blanche) et relancent E40 ; un filtre « Métier »
envoie `trade`. Chargement, « Aucun intervenant. », erreur traités.

**AC-78 — Une cellule mène à ce qu'elle montre.**
Given une cellule `BUSY`, Then elle affiche la référence de l'intervention, en lien vers son
détail. Given `HELD`, Then « Réservé par Camille Dupont ». Given `FREE` ou `OFF`, Then pas de
lien. L'état affiché est `state`, tel que reçu : le front ne croise pas rendez-vous, holds et
disponibilités.

**AC-79 — Lisible au clavier, au lecteur d'écran, sur mobile.**
Given le planning, Then c'est une vraie table (`th` de colonne pour les jours, `th` de ligne
pour l'intervenant, `scope` posé), chaque cellule a un nom accessible complet (« Atelier
Martin, lundi 7 décembre, matin : occupé, INT-2026-0005 »), les liens se parcourent au
clavier, et sous 600 px la table défile horizontalement sans casser la page (comme la liste
des interventions).

**AC-80 — L'accueil selon le rôle.**
Given la racine `/`, Then la redirection suit la première entrée de la navigation de
l'utilisateur : « Tableau de bord » pour `ADMIN` et `STORE`, « Mes rendez-vous » pour
`ARTISAN`, « Mes interventions » pour `CUSTOMER`. Given un `ARTISAN`, Then « Mon planning »
affiche sa seule ligne (ce que E40 renvoie), sans filtre métier. `SlotState` a sa table de
libellés complète.

## Exigences non fonctionnelles

- Aucune bibliothèque de graphiques : nombres, texte et une barre (`LinearProgress` de MUI).
- Aucune opération sur les indicateurs, hormis le formatage (pourcentage, pluriel, dates).
- Couleurs du thème seulement (AC-32).
- Chaque `AC-xx` est cité par au moins un test (`scripts/check-harness.sh`).
