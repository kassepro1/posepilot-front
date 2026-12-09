---
name: spec-to-feature
description: Déroulé obligatoire pour livrer une fonctionnalité PosePilot à partir d'une spec (spec → plan → tests rouges → code → vérification → suivi). À charger AVANT d'écrire ou de modifier du code applicatif, d'ajouter un endpoint, un écran, une migration ou un test, de créer un dossier dans specs/, de cocher une tâche, de mettre à jour un tracking.md, ou de déclarer un travail « fini ». Aussi quand on reprend un travail interrompu ou que check-harness.sh est rouge.
---

# De la spec à la fonctionnalité

Règles de fond : `AGENTS.md`. Cette skill donne l'ordre des gestes et ce qui compte comme
preuve. Elle vaut pour les deux dépôts ; les différences sont en fin de fichier.

## 0. Reprendre

1. Lire `git status` et `git diff` : préserver ce qui est déjà là.
2. Lire le `tracking.md` de la spec en cours (« État courant ») et `tasks/lessons.md`.
3. Relancer la commande de vérification notée dans le suivi. Le suivi dit ce qui a été
   déclaré ; seule la commande dit ce qui est vrai.

## 1. Spec

- Une demande sans spec : créer `specs/NNN-nom/` avec `spec.md`, `plan.md`, `tasks.md`
  et `tracking.md` (les quatre, `check-harness.sh` le vérifie).
- `spec.md` : besoin, périmètre, hors périmètre, critères `AC-01…` en Given/When/Then,
  chacun vérifiable par un test.
- **S'arrêter et faire valider la spec par l'humain.** Pas de code avant.

## 2. Plan

- `plan.md` : architecture, emplacement de chaque règle, contrat, stratégie de test.
- Un contrat se lit, il ne se devine pas : API d'une bibliothèque, schéma d'un outil,
  endpoint du back. Ouvrir la source, noter où on l'a lue.
- `tasks.md` : tâches cochables, chacune liée à ses AC.

## 3. Tests rouges

- Écrire le test avant le code. Son nom cite le critère : `AC-07 — ...`.
- Le lancer et le **voir échouer pour la bonne raison** (l'assertion, pas une erreur de
  compilation ou d'import). Un test jamais vu rouge ne prouve rien.

## 4. Code

- Le minimum pour passer au vert, à l'emplacement prévu par le plan.
- Un écart au plan se décide dans le plan d'abord, puis dans le code.

## 5. Vérification

- Lancer le test ciblé, puis la commande complète du dépôt, puis
  `bash scripts/check-harness.sh`.
- Lire le verdict dans la sortie (`BUILD SUCCESS`, `Tests run:`, `Test Files`), pas
  dans un code de retour derrière un tube. Une sortie vide est un échec du harnais.
- Des rouges en masse sur du code non touché : suspecter l'environnement d'abord
  (daemon Docker, port occupé, dépendances) avant le code.

## 6. Suivi

Après **chaque** étape, avant la suivante, dans `tracking.md` :

- cocher l'étape et la dater ;
- mettre à jour « État courant » (dernière action, prochaine action, commande) ;
- coller la preuve : la commande et les lignes de verdict de sa sortie.

Cocher la tâche dans `tasks.md` seulement à ce moment.

## Ce qui compte comme preuve

| Compte | Ne compte pas |
|---|---|
| Commande + lignes de verdict copiées de sa sortie | « les tests passent » |
| Test vu rouge puis vert | Test écrit après le code et jamais vu rouge |
| Réponse HTTP réelle (`curl -i`) ou capture d'écran | « devrait fonctionner » |
| Sortie de `check-harness.sh` | Code relu et jugé correct |

« Code écrit » n'est pas « vérifié ». Ce qui n'a pas été vérifié se dit tel quel.

## Fini

Tous les AC cités par un test vert, commande complète verte, `check-harness.sh` vert,
suivi à jour avec preuves, `tasks/todo.md` mis à jour. Une correction de l'humain ou un
piège payé en route : une entrée dans `tasks/lessons.md` avant de clore.

## Par dépôt

**posepilot-api**
- Test ciblé : `./mvnw test -Dtest=NomDuTest` · complet : `./mvnw verify` (daemon Docker démarré).
- Citer l'AC dans `@DisplayName`. Les tests créent leurs données.
- Schéma : toujours une **nouvelle** migration `V<n+1>__description.sql`.
- Le contrat vit dans `specs/001-interventions-api/plan.md` (bloc `CONTRAT`). Le changer
  ici d'abord, puis prévenir que la copie du front est à refaire.

**posepilot-front**
- Test ciblé : `npx vitest run chemin/du/fichier.test.tsx` · complet :
  `npm run lint && npm run typecheck && npm test && npm run build`.
- Citer l'AC dans le nom du `it(...)`. Réponses simulées tirées des exemples du contrat.
- Aucune règle métier : si un `if` décide de ce qui est permis, il appartient au back.
- Le bloc `CONTRAT` de `specs/001-ecrans-pilotage/plan.md` est une copie : ne pas le
  modifier ici.
