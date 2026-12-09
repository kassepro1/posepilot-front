# Tâches 010 — Tableau de bord et planning des intervenants (front)

Spec : [spec.md](spec.md) · Plan : [plan.md](plan.md) · Suivi : [tracking.md](tracking.md)

Règle : pour chaque tâche, écrire d'abord le test qui cite l'AC, le voir rouge, coder, le
voir vert, puis cocher ici **et** noter la preuve dans le suivi. Le contrat est déjà en
version 3 : il se code, il ne se modifie pas sans le noter (plan, « Décisions »). Au premier
test écrit, passer le statut de `spec.md` à « à coder » (le harnais vérifie alors tous les AC).

## Spec (architecte)

- [x] A01 — `spec.md`, `plan.md`, `tasks.md`, `tracking.md` ; contrat version 3. (tous)

- [ ] T01 — Types, fixtures (exemples du contrat), libellés, formats. (AC-75)
- [ ] T02 — Tableau de bord : statuts, devis, taux. (AC-75)
- [ ] T03 — Charge par intervenant. (AC-76)
- [ ] T04 — Planning : table, états, légende, navigation de semaine, filtre. (AC-77)
- [ ] T05 — Cellules : liens, détenteur. (AC-78)
- [ ] T06 — Accessibilité et mobile. (AC-79)
- [ ] T07 — Accueil selon le rôle, « Mon planning ». (AC-80)
- [ ] T08 — Commande complète, harnais ; vrai back : `camille` (tableau de bord, planning), `martin` (sa ligne) ; captures à 375, 768, 1280 px. (tous)
- [ ] T09 — `AGENTS.md`, `tasks/lessons.md`, `tasks/todo.md`.
