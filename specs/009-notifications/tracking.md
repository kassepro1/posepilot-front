# Suivi 009 — Notifications (front)

Spec : [spec.md](spec.md) · Plan : [plan.md](plan.md) · Tâches : [tasks.md](tasks.md)

Journal de reprise de cette spec. Mis à jour **après chaque étape**, avant la suivante.
Une étape n'est cochée qu'avec sa preuve plus bas.

## État courant

- **Phase** : **à coder**, implémentation terminée et prouvée : tests unitaires (AC-71 à AC-74) et suite E2E contre la
  vraie pile (API 009, Kafka). Le statut « livrée » sera posé après la revue.
- **Dernière action** (2026-12-10) : T01 à T07.
- **Prochaine action** : revue humaine ; commit par l'orchestrateur.
- **Commande de vérification à relancer** : `npm run lint && npm run typecheck && npm test && npm run build && npm audit --audit-level=high && bash scripts/check-harness.sh` ; E2E : pile **neuve** (P9).
- **Bloquant** : aucun côté front.

## Étapes

- [x] 2026-12-09 — A01 : spec, plan, tâches rédigés ; contrat version 3 en place ; harnais vert, spec signalée « à faire »
- [x] 2026-12-10 — T01 à T05 : types, fixture, libellés, table `NOTIFIED`, lien de la barre et interrogation, écran, lecture, cible, échappement (P1 à P5)
- [x] 2026-12-10 — T06 : commande complète, harnais ; E2E 18 et E2E 19 vus rouges par sabotage, suite complète verte sur pile neuve ; captures 45 à 49 (P6 à P9)
- [x] 2026-12-10 — T07 : `AGENTS.md` (§3, §4 sexies, matrice OWASP A03, A01, A04, §5), leçons L24 et L25, `tasks/todo.md`, CI (étape de pile nommée avec Kafka)

## Preuves

**Contrat lu** : `docs/contrat-api.md` v3 : §2 `Notification`, §3.6 (E36 à E38), §6.3 (E36 à E38 ouverts aux quatre rôles,
« soi »), §6.7 (`429` jamais relancé), §8.3 et §8.4. Le back a apporté des précisions en cours de route ; il les a recopiées
lui-même et `cmp` confirme que les deux copies sont identiques :
- `unreadOnly` invalide → `400` : le front n'envoie que `true` (liste blanche, AC-72) ;
- `createdAt` = `occurredAt` ;
- `message` ≤ 500 caractères, tronqué par « … » : la cellule passe à la ligne (`overflowWrap: 'anywhere'`) ;
- seules les notifications d'onboarding mènent à l'artisan : rien à changer, `target.ts` suit l'ordre de la spec.

Aucune erreur relevée dans le contrat.

**P1 — rouge avant le code** (composants vides, `target` et `listParams` à valeurs fixes, pour échouer sur l'assertion) :
`Layout.test.tsx` : `Tests 13 failed | 6 passed (19)` ; `src/features/notifications` : 20 tests rouges (`Unable to find
role="row"`, `expected null to be '/quotes/7'`, etc.). Dit tel quel : les tests de `notificationsLinkLabel` (libellés) et de
`hasNotifications` (navigation) ont été écrits en même temps que le code et n'ont jamais été vus rouges ; les sabotages S4
et S11 les couvrent. Les tests de rythme ont été réécrits après le premier rouge (leçon L24) ; les sabotages S1 à S3 les
font rougir.

**P2 — tests existants adaptés** (changement voulu par la spec : « la barre gagne l'accès aux notifications »).
`InterventionListPage.test.tsx` (AC-14, clavier) : 13 → 14 tabulations, et le commentaire nomme le nouvel arrêt ; aucune
assertion retirée. `src/test/api.ts` : E37 répond `{ count: 0 }` par défaut (comme E10), surchargeable.

**P3 — vert.** `Test Files 39 passed (39)`, `Tests 407 passed (407)` (371 avant la spec, aucun affaibli). Sous charge
(4 processus `yes`) : 6 × `npx vitest run` → `Tests 407 passed (407)` six fois.

**P4 — interrogation périodique, horloge simulée** (`Layout.test.tsx`, `toFake: ['setInterval', 'clearInterval']`, leçon L24) :
- montage : 1 appel ; toujours 1 à 29 999 ms ; 2 à 30 000 ms ; 3 à 60 000 ms ; le nombre affiché suit ;
- onglet masqué (`visibilityState` + `visibilitychange`) : 0 appel en 5 min, puis reprise à 30 s ;
- `429`, `403`, `404` : un seul appel en 5 min, rien d'affiché ;
- `500` : rien d'affiché, l'interrogation continue ;
- `401` : `/login?expired=1`.

**P5 — sabotages unitaires** (code modifié, tests relancés, code restauré) :

| # | Sabotage | Rouge |
|---|---|---|
| S1 | `refetchInterval` retiré | 3 (AC-71) |
| S2 | `refetchIntervalInBackground: true` | 1 (AC-71, onglet masqué) |
| S3 | interrogation relancée après un refus | 3 (AC-71, AC-81 : 429, 403, 404) |
| S4 | `aria-live="polite"` sur le lien | 1 (AC-71) |
| S5 | intervention avant devis dans `target.ts` | 4 (AC-73, AC-74) |
| S6 | `disabled` retiré du bouton « sur place » | 1 (AC-73, double clic) |
| S7 | POST de lecture aussi pour une notification lue | 1 (AC-73) |
| S8 | aucune invalidation après E38 | 2 (AC-73) |
| S9 | `dangerouslySetInnerHTML` pour le message | 1 (AC-74) ; ESLint `react/no-danger` aussi |
| S10 | `unreadOnly` accepté pour toute valeur | 2 (AC-72) |
| S11 | lien et E37 pour un compte sans rôle | 2 (AC-71) |
| S12 | erreur de E37 affichée en alerte | 5 (AC-71) |
| S13 | `target.ts` lit `type` | 1 (AC-74, test de source) |

**P6 — commande complète.**
- `npm run lint` : vert.
- `npm run typecheck` : vert (`tsc -b`, E2E compris).
- Tests : `Tests 407 passed (407)`.
- Build : `dist/assets/index-*.js 783.45 kB │ gzip: 237.76 kB` (008 : 236,82 kB gzip, soit +0,9 kB) ; `sri : VERT — empreintes
  vérifiées sur 2 ressource(s)`.
- `npm audit --audit-level=high` : `found 0 vulnerabilities`.
- Harnais : `check-harness : VERT — 1 spec(s) « à faire »` (la 010).
- `grep -rlP '[\x{00a0}\x{202f}]' src` : vide (L20).

**P7 — pile E2E.** Démarrée après la fin des tests Maven du back (`docker ps` vide, aucun `surefirebooter`) :
`POSTGRES_HOST_PORT=55432 docker compose -p posepilot-e2e --env-file .env.example up -d --build --wait --wait-timeout 600`.
postgres, keycloak, **kafka**, api et front sont `Healthy` en **61 s**, puis 71 s sur pile neuve, construction comprise.

Le job CI `e2e` lance le même compose, donc aussi Kafka, avec `--wait-timeout 600`, ce qui laisse une large marge ; son étape
s'appelle désormais « postgres, keycloak, kafka, api, front ».

Première passe : `1 failed | 18 passed`. E2E 18 a échoué sur `locator.check: Clicking the checkbox did not change its state` :
la case suit l'URL, que le routeur met à jour un tour plus tard. Correction de l'E2E : `click()` puis `toBeChecked()`. Ensuite :
`2 passed (37.9s)`.

**P8 — E2E vus rouges par sabotage.** Image du front reconstruite avec le sabotage, puis le code est restauré avant la mesure.
- Sabotage « intervalle à 0 » (plus d'interrogation) : E2E 18 rouge à la ligne 99, `Expected: "Notifications, 1 non lue"`
  `Received: "Notifications"`.
- Sabotages « intervalle à 0 » et « E38 vers `/lu` » ensemble : E2E 18 et E2E 19 rouges (`page.waitForResponse: Test
  ended`, lignes 88 et 183 : la requête de lecture attendue ne part jamais).

**P9 — suite complète sur pile neuve.** `down -v`, `up` (image du front reconstruite depuis le code restauré), puis
`E2E_CAPTURES=1 npx playwright test --workers=1 --project=chromium` : **`19 passed (1.4m)`** (E2E 1 à 19). E2E 18 prend
33,4 s, dont une période d'interrogation de 30 s : la pastille passe à 1 sans rechargement, et la notification met environ
1 s à arriver par Kafka. E2E 19 prend 2,7 s. Ensuite `down -v` ; `docker ps` vide.

Captures dans `docs/captures/`, pile neuve, animations désactivées :
- `45-pastille-une-non-lue` (barre de durand, pastille 1) ;
- `46-notifications-non-lue` (liste, « Non lue » en badge et en gras) ;
- `47-notification-ouverte-devis` (devis ouvert, pastille à 0) ;
- `48-notifications-lue` ;
- `49-notifications-magasin` (camille, « Le devis … a été accepté. »).
