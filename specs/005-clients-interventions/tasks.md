# Tâches 005 — Clients, création d'intervention et espace client (front)

Spec : [spec.md](spec.md) · Plan : [plan.md](plan.md) · Suivi : [tracking.md](tracking.md)

Règle : pour chaque tâche, écrire d'abord le test qui cite l'AC, le voir rouge, coder, le
voir vert, puis cocher ici **et** noter la preuve dans le suivi. Le contrat est déjà en
version 3 : il se code, il ne se modifie pas sans le noter (plan, « Décisions »). Au premier
test écrit, passer le statut de `spec.md` à « à coder » (le harnais vérifie alors tous les AC).

## Spec (architecte)

- [x] A01 — `spec.md`, `plan.md`, `tasks.md`, `tracking.md` ; contrat version 3. (tous)

- [x] T01 — Types et fixtures au contrat (`customerId`, `Customer`) ; tests existants verts. (AC-43)
- [x] T02 — Écran « Clients » : liste, recherche, pagination. (AC-43)
- [x] T03 — Formulaire client : validation locale, erreurs serveur. (AC-44)
- [x] T04 — « Nouvelle intervention ». (AC-45)
- [x] T05 — Espace client. (AC-46)
- [x] T06 — Fiche client et lien depuis l'intervention. (AC-47)
- [x] T07 — Navigation, libellés, test d'échappement. (AC-48)
- [x] T08 — Commande complète, harnais ; vrai back : comptes `camille` et `durand` ; captures. (tous)
- [x] T09 — `AGENTS.md`, `tasks/lessons.md`, `tasks/todo.md`.
