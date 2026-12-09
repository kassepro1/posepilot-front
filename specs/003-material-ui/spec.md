# Spec 003 — Passage à Material UI et CSP à nonce (front)

Statut : **en cours** — passage à MUI demandé par Momar le 2026-12-09 (via l'orchestrateur),
consigne valant validation de la spec.
Plan : [plan.md](plan.md) · Tâches : [tasks.md](tasks.md) · Suivi : [tracking.md](tracking.md)

## Besoin

L'interface est réécrite avec Material UI (`@mui/material`, Emotion) pour un rendu homogène
et maintenu, sans rien changer au comportement : mêmes écrans, mêmes appels à l'API, mêmes
messages. Les couleurs ne vivent plus que dans un thème (`src/app/theme.ts`). Emotion injecte
des balises `<style>` : la CSP reste stricte, sans `'unsafe-inline'`, grâce à un nonce tiré
à chaque requête par nginx.

## Périmètre

Dans la spec : barre supérieure, tables, champs, filtres, pagination, alertes, badges de
statut, chargement, en composants MUI ; thème unique ; nonce CSP par requête (nginx
`sub_filter` + cache Emotion) ; tests adaptés au DOM de MUI sans en affaiblir une assertion.

Hors spec : aucun changement de règle, d'appel ou de libellé ; pas de fenêtre de dialogue
(le formulaire de planification reste dans la page, AC-08) ; pas de mode sombre ; pas de
bibliothèque d'icônes.

## Ce qui change dans les specs 001 et 002

Les critères restent vrais et gardent leur numéro. Seules des requêtes de test suivent le DOM
de MUI : l'action dominante se reconnaît à `MuiButton-contained` (au lieu de `btn-primary`),
le badge à `MuiChip-label` (au lieu de `badge`), le message sous un champ a l'identifiant
`<champ>-helper-text` (au lieu de `<champ>-error`). Les listes déroulantes restent des
`<select>` natifs (MUI `TextField select` en mode `native`) : clavier, lecteurs d'écran et
mobile inchangés.

## Critères d'acceptation

**AC-30 — Les styles d'Emotion portent le nonce de la page.**
Given `index.html` contient `<meta property="csp-nonce" content="N">`, When l'application
rend un composant MUI, Then chaque balise `<style>` injectée par Emotion porte `nonce="N"`.

**AC-31 — nginx tire un nonce par requête et la CSP reste sans `'unsafe-inline'`.**
Given l'image Docker du front, When je demande `/` deux fois, Then l'en-tête
`Content-Security-Policy` contient `style-src 'self' 'nonce-X'`, la balise
`<meta property="csp-nonce">` du corps vaut le même X, X change d'une requête à l'autre, et
la configuration ne contient ni `'unsafe-inline'` ni `'unsafe-eval'`.

**AC-32 — Les couleurs ne vivent que dans le thème.**
Given le code de `src/`, Then aucune couleur littérale (`#rgb`, `#rrggbb`, `rgb(`, `hsl(`)
n'apparaît hors de `src/app/theme.ts`, et aucun fichier `.css` applicatif ne subsiste.

**AC-33 — Chaque champ garde un libellé accessible.**
Given les écrans liste, artisans et formulaire de planification, Then chaque `input` et
chaque `select` a un nom accessible ; les messages d'erreur (locaux ou `errors[]` du serveur)
restent reliés au champ (AC-26, AC-28 inchangés).
