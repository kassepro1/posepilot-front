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

## L8 — Un loader sur la route racine rend tout le premier rendu asynchrone (2026-12-09)

**Contexte** : spec 004, garde de session écrite comme le plan le disait (loader `requireSession` sur
`/`). Cinq tests de la 001 lisaient l'état « chargement » juste après le rendu : rouges, alors que rien
de leur écran n'avait changé. Le loader retarde le premier rendu de toute l'arborescence.

**Règle** : une garde qui ne demande aucun appel réseau se rend dans le composant (`<Navigate>` avant
tout enfant) ; les loaders sont pour ce qui doit s'exécuter une seule fois (retour OIDC, déconnexion).
Une batterie de rouges sur du code non touché après un changement de routes : suspecter le routeur.

**Vérifier** : `npx vitest run src/features/interventions/pages/InterventionListPage.test.tsx` (AC-04
lit `role="status"` sans attendre) ; plan 004, écarts 1.

## L9 — Une bibliothèque a ses défauts de stockage : les lire avant de croire « en mémoire » (2026-12-09)

**Contexte** : `oidc-client-ts` 3.5 range par défaut l'utilisateur (jetons) en `sessionStorage` et
l'état du flux en **`localStorage`**. Sans `userStore` explicite, AC-35 aurait été faux en silence ;
la règle ESLint d'origine ne voyait que `sessionStorage.x`, pas `{ store: sessionStorage }`.

**Règle** : pour toute bibliothèque qui touche aux jetons, lire les défauts dans ses types (`.d.ts`) et
prouver par un test **de comportement** (stockages vides après connexion), pas par la configuration.

**Vérifier** : retirer `userStore` de `oidc.ts` fait rougir AC-35 (suivi 004, P4) ; ESLint
`no-restricted-globals` refuse `sessionStorage` passé en valeur.

## L10 — `add_header` dans une location efface ceux du serveur (2026-12-09)

**Contexte** : le `429` de nginx (AC-81) demandait `Retry-After`. Un `add_header` dans la location
d'erreur aurait fait perdre la CSP à nonce et les autres en-têtes sur toutes les réponses `429`
(héritage nginx : tout ou rien).

**Règle** : un en-tête conditionnel se pose au niveau du serveur avec une `map` (valeur vide = en-tête
absent) ; aucune location n'a d'`add_header`.

**Vérifier** : `csp.test.ts` (AC-81 : `@rate_limited` sans `add_header`) ; `curl -i` d'un `429` sur
l'image montre CSP et `Retry-After` (suivi 004, P7).

## L11 — `report-to` fait taire `report-uri` (2026-12-09)

**Contexte** : AC-82, rapports de violation CSP. Avec `report-uri` **et** `report-to`, Chromium a ignoré
`report-uri` et n'a rien envoyé par l'API Reporting sur l'origine HTTP de démonstration : aucun rapport
en 60 s, sans aucune erreur visible. Sans `report-to`, le rapport arrivait en moins de 2 s.

**Règle** : une fonction de sécurité « qui envoie quelque chose » se prouve en provoquant l'événement
dans un vrai navigateur et en lisant ce qui arrive de l'autre côté, pas en lisant la configuration.

**Vérifier** : `csp.test.ts` (AC-82 : `report-to` absent) ; suivi 004, P9 (violation provoquée → `POST
/api/v1/csp-reports` reçu).

## L12 — Le helper de test branchait ce que l'application oubliait (2026-12-09)

**Contexte** : spec 004. `renderAt` appelait `connectSession(router, queryClient)` ; `main.tsx` non. Les 122
tests unitaires passaient ; la suite E2E (session révoquée) est restée sur l'écran au lieu de /login.

**Règle** : tout branchement fait par un helper de test (fournisseur, abonnement, routeur) est aussi exigé
dans le point d'entrée réel, par un test de source ou par un E2E. Une configuration d'URI (redirection,
déconnexion) se prouve contre le vrai fournisseur, pas contre un faux.

**Vérifier** : `auth.test.tsx` (AC-36 : `connectSession(router, queryClient)` dans `main.tsx`) ; E2E 4 et 5.

## L13 — Un test de double clic qui clique « par motif » peut passer pour une autre raison (2026-12-09)

**Contexte** : spec 005, AC-44. Le test cliquait deux fois sur `/Ajout/` : la réponse simulée arrivait tout de
suite, le second clic tombait sur « Ajouter le client » d'un formulaire **vidé**, que la validation locale
bloquait. Vert, mais pas grâce à la garde anti double soumission : le sabotage « validation ignorée » l'a montré
(deux `POST`), le sabotage « `disabled` retiré » ne l'aurait pas fait rougir.

**Règle** : un test de double soumission **retient la réponse** (promesse libérée à la main), vise le libellé
exact de l'état en cours (« Ajout… », « Création… ») et vérifie `disabled` ; il se prouve par le sabotage de la
garde qu'il prétend garder.

**Vérifier** : retirer `disabled={save.isPending}` de `CustomerForm` fait rougir AC-44 « saisie valide » (suivi 005, P4, S11).

## L14 — Un test long dépasse 5 s sous charge et ses restes cassent le suivant (2026-12-09)

**Contexte** : spec 005, AC-45. Un seul test enchaînait frappe temporisée, pause de 400 ms, choix, saisie,
envoi et navigation : 5,1 s sous charge, délai dépassé ; ses `await` restés en vol ont fait rougir le test
suivant du même fichier (« Le métier est obligatoire » absent), alors qu'il était sain.

**Règle** : un test = un comportement ; une temporisation se prouve dans son propre test. Un rouge juste après
un `Test timed out` se lit comme une conséquence avant d'être corrigé.

**Vérifier** : 6 exécutions de `npx vitest run` avec 4 processus `yes`, toutes vertes (suivi 005, P5).

## L15 — `gcTime: 0` ne retire pas un secret du cache des mutations (2026-12-09)

**Contexte** : spec 006, AC-51. Le code d'invitation était la `data` d'une `useMutation` avec `gcTime: 0`.
Le test « traces » (stockages, URL, `queryCache`, `mutationCache`) l'a vu rouge : tant que l'écran est monté,
la mutation, sa réponse et ses `variables` vivent dans le `MutationCache`, que tout outil de débogage ou
tout code qui le parcourt peut lire.

**Règle** : un secret à usage unique ne passe jamais par `data` ni par `variables` d'une mutation. La
réponse est remise à l'état local de l'écran (`onIssued`), la saisie est lue par fermeture au moment de
l'envoi (`mutate()` sans argument). Le test parcourt les deux caches, pas seulement les stockages.

**Vérifier** : sabotages S4 (la mutation renvoie le code) et S5 (`onMutate` garde le code) font rougir
AC-51 / AC-53 (suivi 006).

## L16 — La frappe touche par touche d'un long texte dépasse 5 s sous charge (2026-12-09)

**Contexte** : spec 006, AC-49. Le formulaire d'artisan recalcule l'aide du SIRET à chaque touche ;
trois tests qui tapaient nom, SIRET et téléphone ont dépassé 5 s sous 4 processus `yes`.

**Règle** : le clavier se prouve une fois (AC-14) ; ailleurs, un champ se remplit par `click` puis
`paste`. Le délai par défaut ne s'allonge pas.

**Vérifier** : 6 exécutions de `npx vitest run` sous charge, toutes vertes (suivi 006, P6).

## L17 — Un écran n'appelle pas un endpoint que le menu n'ouvre pas (2026-12-09)

**Contexte** : spec 006. La liste générale des interventions chargeait E6 (artisans, pour son filtre)
pour tout le monde ; un ARTISAN qui l'ouvrait voyait un `403` en console à chaque visite.

**Règle** : une requête annexe (filtre, liste de choix) suit la même table que le menu
(`useNavigation`), jamais un rôle : sans l'entrée, ni appel ni contrôle. L'E2E compte les `403` reçus.

**Vérifier** : AC-38 (« E6 n'est pas appelé ») et E2E 12 (`refused` et `artisanCalls` vides) ; sabotage S6.

## L18 — Un montant se convertit par sa chaîne, jamais par un flottant (2026-12-09)

**Contexte** : spec 007. `Number('1.15') * 100` vaut `114.99999999999999`, `0.07 * 100` vaut `7.000000000000001` ;
à l'affichage, `formatCents(Number.MAX_SAFE_INTEGER)` par `cents / 100` perd le dernier centime (« …409,90 € »
au lieu de « …409,91 € »). Un `Math.round` masquerait le premier cas, pas le second.

**Règle** : saisie → centimes en collant partie entière et décimales complétées (`parseEuros`) ; centimes →
affichage en plaçant la virgule dans la chaîne et en passant une chaîne décimale à `Intl.NumberFormat`. Aucun
total, aucune TVA calculés : ils viennent de la réponse, même pendant l'édition.

**Vérifier** : `validation.test.ts` et `format.test.ts` (AC-57, AC-58) ; test de source AC-58 (aucune opération sur
un champ `…Cents`, ni `reduce`, ni arrondi) ; sabotages S1 à S3 et S8 du suivi 007.

## L19 — Testing Library normalise les espaces du DOM, pas la chaîne attendue (2026-12-09)

**Contexte** : `Intl` fr-FR écrit « 2 093,35 € » avec une espace fine insécable (U+202F) et une insécable (U+00A0).
`getByText` et `toHaveTextContent` ramènent ces espaces du DOM à une espace simple, mais comparent à la chaîne
attendue telle quelle : rouge sur un écran juste. `selectOptions` compare au `innerHTML` (`&nbsp;`) : « 10 % » introuvable.

**Règle** : `getByText` / `toHaveTextContent` avec des espaces simples ; `textContent` comparé avec les vraies
espaces (` `, ` `) ; une option se choisit par sa valeur (`VAT_10`).

**Vérifier** : `QuoteDetailPage.test.tsx` (lignes comparées par `textContent`, totaux par `toHaveTextContent`).

## L20 — Une séquence ` ` peut arriver au fichier comme un caractère invisible (2026-12-09)

**Contexte** : écrits par l'outil, des ` ` sont devenus de vrais caractères U+00A0 : invisibles à la relecture,
signalés par ESLint (`no-irregular-whitespace`) dans le code, mais pas dans les chaînes des tests.

**Règle** : après écriture d'un fichier qui parle d'espaces insécables, `grep -rlP '[\x{00a0}\x{202f}]' src` doit être
vide ; les remettre en séquences d'échappement.

**Vérifier** : la commande ci-dessus, vide (suivi 007).

## L21 — Une table de saisie de 50 lignes se rend en O(n²) (2026-12-09)

**Contexte** : AC-58, ajout jusqu'à 50 lignes : chaque clic rendait toutes les lignes (cinq champs MUI chacune),
6,8 s, délai de 5 s dépassé.

**Règle** : une ligne d'éditeur est un composant `memo` qui reçoit des rappels stables (mises à jour fonctionnelles) ;
le délai d'un test ne s'allonge pas.

**Vérifier** : `NewQuotePage.test.tsx` (« 50 lignes au plus ») vert sous charge.

## L22 — Un E2E qui écrit dans la graine partagée casse un autre E2E (2026-12-10)

**Constat** : E2E 13 planifiait avec « le premier artisan disponible », Atelier Martin ; E2E 2 compte les
interventions de martin (`INT-2026-0005`, `INT-2026-0010`) et a vu une troisième ligne. Par ailleurs,
`acceptQuoteAsStore` lisait le titre `h1` juste après le clic dans la liste : il valait encore
« Interventions » (E2E 7 rouge une fois sur deux).

**Règle** : un E2E qui écrit choisit explicitement des données qu'aucun autre E2E ne compte (ici Cuisines
Bernard) ; on attend un élément propre à la page d'arrivée avant de lire son titre.

**Vérifier** : la suite complète, pas le seul fichier modifié, sur une pile neuve (ordre réel des fichiers).


## L23 — Une règle de calendrier côté API casse les E2E qui datent « dans n jours » (2026-12-10)

**Constat** : spec 008, la semaine type par défaut va du lundi au vendredi. E2E 6 et E2E 7 planifiaient à
`inDays(10)`, un dimanche le jour du codage : plus aucun artisan proposé, E2E 7 rouge pour une raison étrangère
à ce qu'il prouve (le `429`). Le même test aurait été vert un autre jour de la semaine.

**Règle** : un E2E qui planifie choisit un jour ouvré (`weekdayFrom(n)` de `e2e/support.ts`) et évite les périodes
d'absence de la graine (bernard : J+14 à J+20) ; un E2E dépendant du jour se relit comme « vert aujourd'hui, rouge
demain ».

**Vérifier** : `grep -n "fill(inDays(" e2e/*.ts` ne montre que des dates passées par `weekdayFrom`, ou des champs
qui ne planifient pas (validation, pièces).

## L24 — Simuler toute l'horloge fige l'écran ; ne simuler que ce que l'on mesure (2026-12-10)

**Constat** : spec 009, AC-71. Avec `vi.useFakeTimers()` sur `setTimeout` et `setInterval`, la requête E37 partait,
sa réponse était dans le cache de TanStack Query, mais le lien gardait « Notifications » sans nombre : le rendu
attendait une tâche que l'horloge simulée et les tâches réelles (`setImmediate`, lecture du corps de la réponse)
ne faisaient pas avancer ensemble. Un essai isolé passait, le même dans un `describe` échouait : aucun signal fiable.

**Règle** : pour prouver un rythme, ne simuler que la minuterie qui le porte (`toFake: ['setInterval',
'clearInterval']` pour `refetchInterval`) ; `setTimeout` reste réel, donc `findBy`, `waitFor` et les notifications
de TanStack Query marchent comme ailleurs. Une assertion négative (« pas d'appel ») suit une courte attente réelle.

**Vérifier** : `src/app/Layout.test.tsx` (« interrogation périodique ») vert ; sabotages S1 à S3 du suivi 009 rouges.

## L25 — Un E2E sur un événement asynchrone attend borné et part d'un état qu'il a lui-même posé (2026-12-10)

**Constat** : spec 009. Une notification passe par l'outbox, Kafka et le consommateur, puis par une interrogation de
30 s : rien n'est immédiat, et le compte `durand` a déjà des notifications laissées par les E2E précédents (ordre des
fichiers). « La pastille passe à 1 » n'est vrai que si l'on a d'abord tout lu, après l'arrivée des événements déjà émis.

**Règle** : attendre l'arrivée d'un événement par une attente bornée (`toPass`, `toHaveAccessibleName` avec un délai
nommé) ; poser l'état de départ par l'écran sous test (tout marquer comme lu) après avoir vu arriver ce qu'on a
soi-même provoqué ; jamais un `waitForTimeout`.

**Vérifier** : `e2e/notifications.e2e.ts` (E2E 18) vert seul et dans la suite complète, sur pile neuve.

## L26 — Une entrée en tête du menu change tout ce qui lit « la première entrée » (2026-12-10)

**Constat** : spec 010, « Tableau de bord » passe en tête du menu du magasin pour devenir l'accueil (AC-80). Le lien de retour
du détail d'une intervention lisait `useNavigation()[0]` : il est devenu « ← Tableau de bord ». Seul AC-20, qui cliquait
« ← Interventions », l'a vu. Même spec : `Intl` fr-FR écrit le pourcentage avec U+00A0 (« 75 % »), pas U+202F comme les
milliers ; et l'outil d'écriture a de nouveau transformé des séquences `\u…` en caractères invisibles (L20).

**Règle** : un écran qui veut une entrée précise du menu la cherche par son adresse (`find((item) => item.to.endsWith(…))`),
jamais par sa position ; seule l'accueil lit `[0]`. Un attendu qui dépend d'`Intl` se recopie de la sortie réelle, pas de
mémoire. L20 revenue : devenue garde exécutée.

**Vérifier** : sabotage S10 du suivi 010 (AC-20 rouge) ; `bash scripts/check-harness.sh` (contrôle 7 : aucune espace
insécable littérale dans `src/` ni `e2e/`).

## L27 — `pgrep -f motif` se trouve lui-même dans un `bash -c` (2026-12-10)

**Constat** : spec 010, l'attente « Maven a fini » (`until ! pgrep -f surefirebooter`) a tourné plus de 20 minutes après la fin
des tests du back : la ligne de commande du shell qui lançait la boucle contenait elle-même `surefirebooter`.

**Règle** : chercher un processus par `ps aux | grep '[s]urefirebooter'` (le crochet empêche de se trouver soi-même), et
recouper avec `docker ps` ; une attente qui dure se vérifie à la main avant d'être crue.

**Vérifier** : `ps aux | grep '[s]urefirebooter'` vide pendant que la boucle tourne encore = boucle fausse.

## L28 — Une liste blanche d'URL lit la chaîne que le navigateur lira, pas la chaîne reçue (2026-12-10)

**Constat** : revue de sécurité. `safeReturnTo` refusait `//evil.example` par motif sur la chaîne reçue, mais laissait passer
`/\t/evil.example` : l'analyseur d'URL du navigateur retire tabulations et sauts de ligne, et navigue vers `//evil.example`.
Même revue : `redirect()` dans un loader **ajoute** une entrée d'historique ; `/auth/callback?code=…` restait derrière « Retour ».

**Règle** : refuser tout caractère de contrôle, puis résoudre (`new URL(value, origin)`), exiger la même origine et appliquer
les refus sur le `pathname` résolu ; rendre `pathname + search + hash`. Un retour d'authentification part par `replace()`.

**Vérifier** : `auth.test.tsx` (AC-34 : caractères de contrôle, `%09` décodé, `historyAction` `REPLACE`).
