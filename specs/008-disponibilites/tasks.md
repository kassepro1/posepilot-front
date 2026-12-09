# Tâches 008 — Disponibilités et indisponibilités des intervenants (front)

Spec : [spec.md](spec.md) · Plan : [plan.md](plan.md) · Suivi : [tracking.md](tracking.md)

Règle : pour chaque tâche, écrire d'abord le test qui cite l'AC, le voir rouge, coder, le
voir vert, puis cocher ici **et** noter la preuve dans le suivi. Le contrat est déjà en
version 3 : il se code, il ne se modifie pas sans le noter (plan, « Décisions »). Au premier
test écrit, passer le statut de `spec.md` à « à coder » (le harnais vérifie alors tous les AC).

## Spec (architecte)

- [x] A01 — `spec.md`, `plan.md`, `tasks.md`, `tracking.md` ; contrat version 3. (tous)

- [ ] T01 — Types, fixtures, `DAY_LABELS`, `conflicts` dans le type du problème. (AC-70)
- [ ] T02 — Grille hebdomadaire. (AC-65)
- [ ] T03 — Formulaire d'indisponibilité, validation locale, erreurs serveur. (AC-66)
- [ ] T04 — Affichage du conflit, sans contournement. (AC-67)
- [ ] T05 — Liste et retrait. (AC-68)
- [ ] T06 — Accès : intervenant, magasin. (AC-69)
- [ ] T07 — `OUTSIDE_AVAILABILITY` à la planification. (AC-70)
- [ ] T08 — Commande complète, harnais ; vrai back : `martin` pose une absence, conflit, puis `camille` déplanifie ; captures. (tous)
- [ ] T09 — `AGENTS.md`, `tasks/lessons.md`, `tasks/todo.md`.
