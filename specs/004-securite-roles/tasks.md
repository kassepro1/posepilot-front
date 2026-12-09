# Tâches 004 — Connexion OIDC, rôles et affichage selon le rôle (front)

Spec : [spec.md](spec.md) · Plan : [plan.md](plan.md) · Suivi : [tracking.md](tracking.md)

Règle : pour chaque tâche, écrire d'abord le test qui cite l'AC, le voir rouge, coder, le
voir vert, puis cocher ici **et** noter la preuve dans le suivi. Le contrat est déjà en
version 3 : il se code, il ne se modifie pas sans le noter (plan, « Décisions »). Au premier
test écrit, passer le statut de `spec.md` à « à coder » (le harnais vérifie alors tous les AC).

## Spec (architecte)

- [x] A01 — `spec.md`, `plan.md`, `tasks.md`, `tracking.md` ; contrat version 3. (tous)

- [ ] T01 — Doc de `oidc-client-ts` lue et notée ; dépendance installée ; `npm audit` vert. (tous)
- [ ] T02 — `renderApp` avec session et `Me` simulés ; les 85 tests existants verts. (AC-35)
- [ ] T03 — `shared/auth/oidc.ts`, `session.ts` ; jetons en mémoire. (AC-35)
- [ ] T04 — `/login`, `/auth/callback`, garde de route, `returnTo` en liste blanche. (AC-34)
- [ ] T05 — `client.ts` : en-tête, `401`. (AC-35, AC-36)
- [ ] T06 — `403` affiché. (AC-37)
- [ ] T07 — E10, `navigation.ts`, barre supérieure. (AC-38)
- [ ] T08 — Actions selon `allowedTransitions` ; `SLOT_HELD` nommé. (AC-39, AC-42)
- [ ] T09 — Déconnexion. (AC-40)
- [ ] T10 — CSP `connect-src`, `.env.example`. (AC-41)
- [ ] T11 — Commande complète, harnais, image Docker ; vrai back et vrai Keycloak : connexion des comptes `camille` et `martin`, session expirée, console sans violation de CSP ; captures. (tous)
- [ ] T12 — `AGENTS.md` (spec en cours), `tasks/lessons.md`, `tasks/todo.md`.
