# Tâches 005 — Clients, création d'intervention et espace client (front)

Spec : [spec.md](spec.md) · Plan : [plan.md](plan.md) · Suivi : [tracking.md](tracking.md)

Règle : pour chaque tâche, écrire d'abord le test qui cite l'AC, le voir rouge, coder, le
voir vert, puis cocher ici **et** noter la preuve dans le suivi. Le contrat est déjà en
version 3 : il se code, il ne se modifie pas sans le noter (plan, « Décisions »). Au premier
test écrit, passer le statut de `spec.md` à « à coder » (le harnais vérifie alors tous les AC).

## Spec (architecte)

- [x] A01 — `spec.md`, `plan.md`, `tasks.md`, `tracking.md` ; contrat version 3. (tous)

- [ ] T01 — Types et fixtures au contrat (`customerId`, `Customer`) ; tests existants verts. (AC-43)
- [ ] T02 — Écran « Clients » : liste, recherche, pagination. (AC-43)
- [ ] T03 — Formulaire client : validation locale, erreurs serveur. (AC-44)
- [ ] T04 — « Nouvelle intervention ». (AC-45)
- [ ] T05 — Espace client. (AC-46)
- [ ] T06 — Fiche client et lien depuis l'intervention. (AC-47)
- [ ] T07 — Navigation, libellés, test d'échappement. (AC-48)
- [ ] T08 — Commande complète, harnais ; vrai back : comptes `camille` et `durand` ; captures. (tous)
- [ ] T09 — `AGENTS.md`, `tasks/lessons.md`, `tasks/todo.md`.
