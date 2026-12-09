# Tâches 006 — Intervenants : type, SIRET, onboarding et espace intervenant (front)

Spec : [spec.md](spec.md) · Plan : [plan.md](plan.md) · Suivi : [tracking.md](tracking.md)

Règle : pour chaque tâche, écrire d'abord le test qui cite l'AC, le voir rouge, coder, le
voir vert, puis cocher ici **et** noter la preuve dans le suivi. Le contrat est déjà en
version 3 : il se code, il ne se modifie pas sans le noter (plan, « Décisions »). Au premier
test écrit, passer le statut de `spec.md` à « à coder » (le harnais vérifie alors tous les AC).

## Spec (architecte)

- [x] A01 — `spec.md`, `plan.md`, `tasks.md`, `tracking.md` ; contrat version 3. (tous)

- [x] T01 — Types et fixtures au contrat (`trades`, type, SIRET, onboarding) ; libellés ; tests existants verts. (AC-56)
- [x] T02 — `isValidSiret` et formulaire d'invitation. (AC-49)
- [x] T03 — Table des artisans, badge, filtre. (AC-50)
- [x] T04 — Fiche côté magasin : dossier, valider, refuser. (AC-52)
- [x] T05 — Code d'invitation. (AC-51)
- [x] T06 — « Mon profil » : lier son compte. (AC-53)
- [x] T07 — « Mon profil » : profil, pièces, soumission. (AC-54)
- [x] T08 — « Mes rendez-vous ». (AC-55)
- [x] T09 — Actions selon `allowedActions` seulement. (AC-56)
- [x] T10 — Commande complète, harnais ; vrai back : parcours complet avec `camille` et `nouveau` ; captures. (tous)
- [x] T11 — `AGENTS.md`, `tasks/lessons.md`, `tasks/todo.md`.
