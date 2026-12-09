# Suivi 001 — Écrans de pilotage

Spec : [spec.md](spec.md) · Plan : [plan.md](plan.md) · Tâches : [tasks.md](tasks.md)

Journal de reprise de cette spec. Mis à jour **après chaque étape**, avant la suivante :
si la machine s'arrête maintenant, ce fichier dit exactement où reprendre. Une étape
n'est cochée qu'avec sa preuve plus bas.

## État courant

- **Phase** : trois écrans codés et testés ; section sécurité appliquée ; image Docker construite.
- **Dernière action** (2026-12-09) : commande complète verte, harnais vert, `docker build` réussi (P5, P6).
- **Prochaine action** : pousser les dépôts et lancer la CI (T14).
- **Commande de vérification à relancer** : `npm run lint && npm run typecheck && npm test && npm run build && bash scripts/check-harness.sh && docker build .`
- **Bloquant** : le back n'a pas encore de code (ni compose) : pas de vérification contre le vrai back.

## Étapes

- [x] 2026-12-09 — `spec.md`, `plan.md`, `tasks.md` rédigés
- [x] 2026-12-09 — Harnais posé (`AGENTS.md`, gardes, CI) et vu rouge (P1), gardes essayées dans les deux sens (P2)
- [x] 2026-12-09 — Spec : passage au code demandé par Momar (consigne du 2026-12-09 : « tu codes le front aujourd'hui »). Validation formelle de `spec.md` à confirmer (statut non modifié).
- [x] 2026-12-09 — T01 à T04 — socle (P3, P5)
- [x] 2026-12-09 — T05 à T10 — interventions (P4, P5)
- [x] 2026-12-09 — T11 et T12 — artisans (P5)
- [x] 2026-12-09 — S01 à S06 — sécurité d'abord (P6)
- [~] 2026-12-09 — T13 revue design sur faux back (P7) ; T13b Docker (P6) ; T14 harnais vert en local, CI non lancée
- [x] T15 — vrai back
- [ ] Clôture : revue dans `tasks/todo.md`, leçons notées

## Preuves

### P1 — 2026-12-09 — `bash scripts/check-harness.sh` : ROUGE (attendu)

Aucun test n'existe encore : chaque critère est signalé comme non prouvé. C'est l'état
de départ voulu ; le harnais passera au vert quand chaque AC sera cité par un test.
Code de retour : 1.

```
ECHEC : AC-01 (specs/001-ecrans-pilotage/spec.md) n'est cité par aucun test.
ECHEC : AC-02 (specs/001-ecrans-pilotage/spec.md) n'est cité par aucun test.
ECHEC : AC-03 (specs/001-ecrans-pilotage/spec.md) n'est cité par aucun test.
ECHEC : AC-04 (specs/001-ecrans-pilotage/spec.md) n'est cité par aucun test.
ECHEC : AC-05 (specs/001-ecrans-pilotage/spec.md) n'est cité par aucun test.
ECHEC : AC-06 (specs/001-ecrans-pilotage/spec.md) n'est cité par aucun test.
ECHEC : AC-07 (specs/001-ecrans-pilotage/spec.md) n'est cité par aucun test.
ECHEC : AC-08 (specs/001-ecrans-pilotage/spec.md) n'est cité par aucun test.
ECHEC : AC-09 (specs/001-ecrans-pilotage/spec.md) n'est cité par aucun test.
ECHEC : AC-10 (specs/001-ecrans-pilotage/spec.md) n'est cité par aucun test.
ECHEC : AC-11 (specs/001-ecrans-pilotage/spec.md) n'est cité par aucun test.
ECHEC : AC-12 (specs/001-ecrans-pilotage/spec.md) n'est cité par aucun test.
ECHEC : AC-13 (specs/001-ecrans-pilotage/spec.md) n'est cité par aucun test.
ECHEC : AC-14 (specs/001-ecrans-pilotage/spec.md) n'est cité par aucun test.
check-harness : ROUGE
```

### P2 — 2026-12-09 — Les gardes essayées dans les deux sens

Sur une copie jetable des deux dépôts (hors dépôt) :

- `check-harness.sh` avec un fichier de test factice citant les 14 AC : `check-harness : VERT`, code 0.
- puis un AC retiré, un lien cassé dans `AGENTS.md`, une valeur changée dans le bloc
  `CONTRAT` : trois lignes `ECHEC` distinctes, code 1.
- `guard-protected-files.sh` (même script que le back, essayé là-bas) : écriture de
  `.env` et `.env.local` bloquée (code 2), `.env.example` autorisé (code 0) ; `cat .env`
  bloqué, `grep -r process.env src` autorisé.

Non essayé : le hook dans une vraie session d'agent, et `opencode.json` dans OpenCode
(à faire en T01, voir leçon L1).

### P3 — 2026-12-09 — Versions lues, pas devinées

- `npm view vite@8.4.2 engines` → `node: '^20.19.0 || >=22.12.0'` ; `npm view react-router@8.5.3 engines` → `node: '>=22.22.0'`.
  Node installé : `v22.22.2` → `.nvmrc` = `22.22.2`, `engines.node >=22.22.0`.
- `npm view typescript-eslint peerDependencies` → `typescript: '>=4.8.4 <6.1.0'` → TypeScript `~6.0.3`.
- `npm view eslint-plugin-react peerDependencies` → `eslint: '^3 || … || ^9.7'` → ESLint 9.
- React Router 8 : `node_modules/react-router/CHANGELOG.md` (v8.0.0 : `react-router-dom` supprimé,
  `RouterProvider` depuis `react-router/dom`) et `docs/start/data/installation.md`, `routing.md`.
- `@testing-library/jest-dom` 8 : README, « supports vitest 5 or later », `import '@testing-library/jest-dom/vitest'`.

### P4 — 2026-12-09 — Tests vus rouges (sabotage du code, puis restauration)

Les tests ont été écrits avec le code, pas strictement avant : leur pouvoir de détection a
été prouvé par sabotage. Chaque sabotage restauré ensuite, suite revenue à 34/34.

| Sabotage | Résultat |
|---|---|
| `ErrorMessage` n'affiche plus `detail` | `Tests  7 failed \| 27 passed (34)` (AC-04, 05, 07, 10, 11, 12) |
| `customerName` rendu par `dangerouslySetInnerHTML` | test « Sécurité » rouge ; ESLint : `error Dangerous property 'dangerouslySetInnerHTML' found react/no-danger` |
| liste blanche de `status` retirée | `Tests  2 failed` (AC-02) |
| « Planifier » appelle E3 | `Tests  5 failed` (AC-08, AC-09, AC-10) |

Bug trouvé en revue visuelle (P7) : après une planification réussie, l'action dominante
disparaissait (état « formulaire ouvert » resté vrai, le rappel `onSuccess` de `mutate` ne
part pas quand le formulaire est démonté). Corrigé en dérivant l'état de
`allowedTransitions` ; assertion ajoutée à AC-09 (`Démarrer` a `btn-primary`). Elle n'a
**pas** pu être vue rouge sous jsdom (ordre de rendu différent du navigateur) : voir leçon L3.

### P5 — 2026-12-09 — Commande complète et harnais : VERT

```
$ npm run lint && npm run typecheck && npm test && npm run build
 Test Files  5 passed (5)
      Tests  34 passed (34)
✓ built in 189ms
$ bash scripts/check-harness.sh
check-harness : VERT
```
(lint et typecheck sans aucune sortie d'erreur ; contrat comparé à `../posepilot-api` : identique.)

### P6 — 2026-12-09 — Sécurité et Docker

```
$ npm audit --audit-level=high
found 0 vulnerabilities
$ docker build -t posepilot-front:local .   → image construite
$ docker run --network pp-test -p 3999:80 posepilot-front:local ; curl -si :3999/interventions/3
HTTP/1.1 200 OK
Server: nginx                       (server_tokens off : pas de version)
Cache-Control: no-cache
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
X-Frame-Options: DENY
$ docker exec … id   → uid=101(nginx) gid=101(nginx)
GET /api/v1/artisans sans service « api » → 502 (nginx démarre quand même grâce au resolver Docker)
```
Le build Vite ne contient ni script ni style en ligne, ni URI `data:` (vérifié par `grep`) : la CSP `'self'` tient.

### P7 — 2026-12-09 — Revue visuelle sur un **faux back** (pas le vrai)

L'API n'existe pas encore. Pour relire le design, un serveur jetable (hors dépôt) a servi
des données calquées sur le contrat ; Vite en dev a proxifié `/api`. Parcours au MCP
Playwright : liste, filtre, focus clavier, détail, ouverture de la planification, 409
`ARTISAN_UNAVAILABLE` affiché formulaire ouvert et saisie conservée, planification réussie,
400 `VALIDATION_ERROR` sur le téléphone, vue 390px. Captures `docs/captures/simule-*.png`.
**Ce n'est pas T15** : à refaire contre le vrai back.

Règles du plan §4 relues sur les captures : pas de cartes ni d'ombres ; rayon 6px (4px les
badges) ; une seule action pleine par écran (aucune sur la liste) ; statut toujours en
texte ; orange limité au badge « À planifier » ; focus visible (capture 07) ; table à
filets horizontaux, chiffres tabulaires ; barre supérieure en logo texte. Corrections
faites pendant la revue : double filet au-dessus du formulaire, alignement de la barre
supérieure sur la colonne, tables défilantes sur mobile, favicon manquant (404).

## Sources lues

- Hooks et permissions Claude Code : code.claude.com/docs/en/hooks et /permissions (2026-12-09).
- Permissions et MCP OpenCode : opencode.ai/docs/permissions, /mcp-servers, /config (2026-12-09).
- React Router 8.5.3 : `node_modules/react-router/CHANGELOG.md` et `docs/start/data/*.md` (2026-12-09).
- Vite 8.4 / create-vite 9.4 : gabarit `react-ts` généré le 2026-12-09, `npm view vite engines`.
- `@testing-library/jest-dom` 8 : README (intégration Vitest 5).

## Anomalies rencontrées

- Action dominante perdue après planification (P4, corrigé).
- Le gabarit `create-vite` du jour propose oxlint et TypeScript 7 : incompatibles avec la
  chaîne ESLint attendue (P3).

### P8 — T15 : vrai back, 2026-12-09 15:08 (vérification de l'orchestrateur)
`docker compose up -d --build` lancé depuis `posepilot-api` : postgres, api et front sains.
- Navigateur (Playwright, 1280×800), écran Liste : les 12 interventions du jeu de démo s'affichent.
- Écran Détail, INT-2026-0004 : choix de la date du 11/12, la liste ne propose que « Cuisines Bernard » (Atelier Martin, déjà pris ce jour-là, est bien exclu) ; après confirmation, le statut passe à « Planifiée », l'historique compte 1 ligne et les actions affichées sont Démarrer, Déplanifier et Annuler.
- Écran Artisans : le formulaire vide est bloqué par la validation native.
- 409, provoqué par l'API à travers nginx, car l'interface ne propose jamais un artisan occupé : `POST /api/v1/interventions/1/schedule {"scheduledDate":"2026-12-11","artisanId":2}` → `409 ARTISAN_UNAVAILABLE`, puis une date passée → `400 DATE_IN_PAST`.
- Captures réelles dans `docs/captures/01..04-*.png`, les captures `simule-*` ont été supprimées.
