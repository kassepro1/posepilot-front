# Tâches 007 — Devis (front)

Spec : [spec.md](spec.md) · Plan : [plan.md](plan.md) · Suivi : [tracking.md](tracking.md)

Règle : pour chaque tâche, écrire d'abord le test qui cite l'AC, le voir rouge, coder, le
voir vert, puis cocher ici **et** noter la preuve dans le suivi. Le contrat est déjà en
version 3 : il se code, il ne se modifie pas sans le noter (plan, « Décisions »). Au premier
test écrit, passer le statut de `spec.md` à « à coder » (le harnais vérifie alors tous les AC).

## Spec (architecte)

- [x] A01 — `spec.md`, `plan.md`, `tasks.md`, `tracking.md` ; contrat version 3. (tous)

- [x] T01 — Types, fixtures (exemple de référence), libellés, `formatCents` ; fixtures de détail avec `schedulable` ; tests existants verts. (AC-64)
- [x] T02 — Liste des devis. (AC-57)
- [x] T03 — `parseEuros`, éditeur de lignes, création et modification ; totaux de la réponse seulement. (AC-58)
- [x] T04 — Envoi, lecture seule. (AC-59)
- [x] T05 — Vue client, confirmation, décision. (AC-60, AC-61)
- [x] T06 — Détail d'intervention : bloc Devis, `schedulable`, « Créer un devis ». (AC-62, AC-63)
- [x] T07 — Commande complète, harnais ; vrai back : devis rédigé par `camille`, accepté par `durand`, planification ; captures. (tous)
- [x] T08 — `AGENTS.md`, `tasks/lessons.md`, `tasks/todo.md`.
