# Leçons — posepilot-front

À lire en début de session. Une leçon = un contexte, une règle, un moyen de la vérifier.
Une leçon qui revient devient une garde exécutée (test ou contrôle de `check-harness.sh`).

## L1 — Le schéma d'un outil se lit dans sa doc du jour (2026-12-09)

**Contexte** : en écrivant `opencode.json`, le format attendu de mémoire était un objet
`permission` avec des clés `bash` et `edit`. La doc actuelle (opencode.ai/docs/permissions)
décrit un tableau `permissions` de règles `{action, resource, effect}`, où la dernière
règle qui correspond l'emporte. Une configuration écrite de mémoire aurait été ignorée en
silence : une garde qui ne garde rien.

**Règle** : avant d'écrire une configuration d'outil ou d'utiliser une API de
bibliothèque, ouvrir la doc de la version utilisée et noter la source. Vaut pour Vite 8,
React Router 8 et TanStack Query 5.

**Vérifier** : la source est citée dans le suivi de la spec.

## L2 — Une garde sur `.env` attrape aussi `process.env` (2026-12-09)

**Contexte** : la première règle shell écrite pour bloquer les fichiers `.env` refusait
toute commande contenant `.env`, donc aussi `grep -r process.env src`. Une garde qui
bloque le travail normal finit désactivée.

**Règle** : une garde s'essaie dans les deux sens avant d'entrer au dépôt : ce qu'elle
doit bloquer, et ce qu'elle doit laisser passer.

**Vérifier** : `echo '{"tool_name":"Bash","tool_input":{"command":"grep -r process.env src"}}' | bash scripts/guard-protected-files.sh`
sort en code 0 ; la même chose avec `cat .env` sort en code 2.

## L3 — Un rappel `onSuccess` passé à `mutate` ne part pas si le composant est démonté (2026-12-09)

**Contexte** : le formulaire de planification se fermait par `mutate(body, { onSuccess: onClose })`.
Après succès, l'invalidation recharge le détail, `SCHEDULED` sort d'`allowedTransitions`,
le formulaire est démonté avant le rappel : `onClose` n'est jamais appelé, l'état « ouvert »
reste vrai et masque l'action dominante. Les tests jsdom passaient (ordre de rendu
différent) ; seule la revue dans un navigateur l'a montré.

**Règle** : un état d'interface qui dépend d'une donnée serveur se **dérive** de cette donnée
(`scheduleOpen && allowedTransitions.includes('SCHEDULED')`) au lieu d'être remis à zéro
par un rappel de mutation. Un écran se regarde dans un navigateur, pas seulement en jsdom.

**Vérifier** : AC-09 contrôle que la première transition redevient l’action dominante (`MuiButton-contained` depuis la spec 003) après la
planification ; revue visuelle (capture `simule-04-planifiee.png`).

## L4 — Le gabarit `create-vite` change : lire ce qu'il génère (2026-12-09)

**Contexte** : `npm create vite@latest` (9.4) génère oxlint, TypeScript 7 et aucun
`"strict"` explicite. `typescript-eslint` exige TypeScript `<6.1` et `eslint-plugin-react`
ESLint `<10`.

**Règle** : après un scaffold, relire `package.json` et les `tsconfig` ; vérifier les
`peerDependencies` (`npm view <paquet> peerDependencies`) avant de fixer une version.

**Vérifier** : `npm ls` sans `invalid` ni `UNMET PEER`.

## L5 — Une URL changée n'est pas encore une requête partie (2026-12-09)

**Contexte** : un test d'AC-23 attendait le changement d'URL dans un `waitFor`, puis lisait le dernier appel E1
hors du `waitFor`. TanStack Query lance la requête un tour plus tard : vert sur une machine calme, rouge 4 fois
sur 6 sous charge (pendant un `docker build`).

**Règle** : toute assertion sur un appel réseau déclenché par un rendu va **dans** le `waitFor` (ou suit un
`findBy` qui en dépend). Un test asynchrone se relance sous charge avant d'être déclaré stable.

**Vérifier** : 6 exécutions de `npx vitest run` avec 4 processus `yes` en parallèle, toutes vertes (suivi 002, P7).

## L6 — Une garde par motif lit aussi les commentaires (2026-12-09)

**Contexte** : le test AC-31 refuse tout `unsafe-inline` dans `nginx.conf`. Le commentaire
ajouté au-dessus de la CSP disait « Jamais 'unsafe-inline' » : test rouge sur une config saine.
À l'inverse, affaiblir la garde (ne lire que la ligne `add_header`) aurait laissé passer un
second `add_header` ailleurs.

**Règle** : on reformule le commentaire, on ne rétrécit pas la garde. Un commentaire n'écrit pas
le mot interdit qu'une garde cherche.

**Vérifier** : `npx vitest run src/app/csp.test.ts` vert ; `grep -c unsafe nginx.conf` vaut 0.

## L7 — MUI change le DOM, pas le comportement : adapter la requête, pas l'assertion (2026-12-09)

**Contexte** : passage à MUI (spec 003). Un bouton MUI désactivé porte `pointer-events: none` :
user-event refuse le clic (AC-22 rouge). Les classes `btn-primary`, `badge` et l'id
`<champ>-error` disparaissent.

**Règle** : remplacer la classe par son équivalent MUI (`MuiButton-contained`, `MuiChip-label`,
`<champ>-helper-text`), garder le `<select>` natif (`TextField select` + `native`) pour ne pas
toucher aux tests clavier, et couper `pointerEventsCheck` dans `renderAt` plutôt que de retirer
le clic : il prouve justement que l'attribut `disabled` tient.

**Vérifier** : `git diff` des `*.test.tsx` de la 001 et de la 002 : cinq lignes, chacune un
remplacement un pour un, aucune assertion retirée.
