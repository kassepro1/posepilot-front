# Suivi 005 — Clients, création d'intervention et espace client (front)

Spec : [spec.md](spec.md) · Plan : [plan.md](plan.md) · Tâches : [tasks.md](tasks.md)

Journal de reprise de cette spec. Mis à jour **après chaque étape**, avant la suivante.
Une étape n'est cochée qu'avec sa preuve plus bas.

## État courant

- **Phase** : **à coder**, implémentation terminée et prouvée : tests unitaires (AC-43 à AC-48) et suite E2E contre la vraie pile (API 005) ; statut « livrée » à poser après revue.
- **Dernière action** (2026-12-09) : T08 — suite E2E (10 tests, dont E2E 9 et 10 neufs) verte trois fois, dont une sur pile neuve ; nouveaux tests vus rouges par sabotage ; captures 10 à 17 (P6).
- **Prochaine action** : revue de l'orchestrateur, commit ; puis statut « livrée ».
- **Commande de vérification à relancer** : `npm run lint && npm run typecheck && npm test && npm run build && npm audit --audit-level=high && bash scripts/check-harness.sh`
- **Bloquant** : aucun.

## Étapes

- [x] 2026-12-09 — A01 : spec, plan, tâches rédigés ; contrat version 3 en place ; harnais vert, spec signalée « à faire »
- [x] 2026-12-09 — T01 : types et fixtures au contrat (`customerId`, `Customer`, `Me.customerId` du client) ; **124/124 verts avant tout test neuf** (P1) ; statut « à coder »
- [x] 2026-12-09 — T02 à T07 : tests AC-43 à AC-48 écrits, vus rouges (P2), code, verts (P3) ; sabotages (P4) ; stabilité sous charge (P5)
- [x] 2026-12-09 — T09 (partiel) : `AGENTS.md` (§3, §4 bis, §4 quinquies, §4 septies OWASP, §5), plan « Écarts », leçons L13 et L14
- [x] 2026-12-09 — T08 : E2E contre la vraie pile (API 005 livrée par l'agent API), comptes `camille` et `durand` ; captures (P6)

## Preuves

### P1 — Types et fixtures au contrat, tests existants verts (T01)

Contrat lu : `docs/contrat-api.md` §2 (`Customer`, `InterventionSummary.customerId`, `Me.customerId`),
§3.1 (E1 `customerId`, `sort` ; E11), §3.3 (E12 à E15, règles de format), §4 (`EMAIL_ALREADY_USED`),
§6.3 (matrice : E11 à E15 `ADMIN`/`STORE` ; E1, E2 « soi » pour `CUSTOMER`). Aucune erreur trouvée dans le contrat.

```
$ npx vitest run          (types et fixtures modifiés, aucun test neuf)
 Test Files  17 passed (17)
      Tests  124 passed (124)
```

### P2 — AC vus rouges avant le code

Fonctions pures (modules absents puis bouchons vides, pour voir l'assertion échouer et pas l'import) :

```
$ npx vitest run src/features/customers src/features/interventions/listParams.test.ts src/features/interventions/validation.test.ts src/shared/auth
     × AC-45 — client, adresse de 5 à 255 caractères (bords retirés) et métier obligatoires
     × AC-38, AC-48 — une table rôle → entrées, union dédoublonnée pour plusieurs rôles
     × AC-48 — « Clients » pour ADMIN et STORE seulement ; « Mes interventions » (espace client) pour CUSTOMER
     × AC-47 — customerId : identifiant entier positif gardé, toute autre valeur écartée ; écrit dans l’URL
     × AC-43 — q (1 à 100 caractères, bords retirés) et page (entier ≥ 0) gardés
     × AC-43 — toute autre valeur est écartée
     × AC-43 — seuls les paramètres utiles s’écrivent dans l’URL
     × AC-44 — nom d’un caractère, e-mail sans @, téléphone de 9 chiffres, adresse de 4 caractères : un message par champ
     × AC-44 — champs vides : obligatoires ; bornes hautes dépassées
```

Écrans (tests écrits, aucun écran ni route) :

```
$ npx vitest run
     × AC-46, AC-48 — CUSTOMER : « Mes interventions » seulement, et / mène à son espace
     × AC-14 — filtres libellés, statut en texte, ligne atteignable au clavier      (Clients et « Nouvelle intervention » : 2 arrêts de plus)
     × AC-47 — filtre client porté par l’URL : customerId envoyé, nom du client affiché ; « Retirer le filtre » le retire
     × AC-45 — … (8 tests : recherche temporisée, validation, errors[], 404, double clic, client créé sur place, bouton de la liste)
     × AC-46 — … (3 tests : tri SCHEDULED_ASC sans filtre, chargement et vide, détail sans action)
     × AC-43 — … (6 tests : table, états, recherche temporisée, liste blanche, pagination) ; × AC-48 — HTML en texte (liste, fiche)
     × AC-44 — … (7 tests : validation, POST unique, errors[], 409 EMAIL_ALREADY_USED, modification)
     × AC-47 — … (5 tests : fiche, tirets, lien vers la liste filtrée, 404, lien depuis le détail)
⎯⎯⎯⎯⎯⎯ Failed Tests 34 ⎯⎯⎯⎯⎯⎯⎯
 Test Files  7 failed | 16 passed (23)
      Tests  34 failed | 135 passed (169)
```

Chaque rouge est une assertion (« Unable to find role="heading" and name "Mme Durand" », « expected null to be '4' »…),
pas une erreur d'import. Deux tests « négatifs » (pas de bouton pour l'intervenant, nom en texte sans l'entrée
« Clients ») passaient avant le code : ils sont prouvés par sabotage (P4, S2 et S3). Le test d'accessibilité des
nouveaux champs (AC-44, AC-45) a été écrit après les écrans : prouvé par sabotage (S6).

Tests existants adaptés au changement voulu par la spec (« AC-38 : la navigation gagne « Clients » … et « Mes
interventions » ») — aucune assertion retirée :
- `Layout.test.tsx` : le menu `STORE` attend `['Interventions', 'Clients', 'Artisans']` ; le cas `CUSTOMER` sort de
  « aucune entrée, un message » (gardé pour le compte sans rôle) et devient un test AC-46/AC-48 (son espace).
- `navigation.test.ts` : mêmes listes, plus le cas `CUSTOMER`.
- `InterventionListPage.test.tsx` (AC-14) : 12 tabulations au lieu de 10 (« Clients », « Nouvelle intervention »),
  même assertion finale (la première ligne a le focus).

### P3 — Vert, commande complète (T02 à T07)

```
$ npm run lint
> eslint .                                   (aucune sortie : 0 erreur)
$ npm run typecheck
> tsc -b                                     (aucune sortie)
$ npm test
 Test Files  23 passed (23)
      Tests  171 passed (171)
$ npm run build
dist/assets/index-gw1xw1Id.js   716.73 kB │ gzip: 219.57 kB
sri : VERT — empreintes vérifiées sur 2 ressource(s) de dist/index.html
$ npm audit --audit-level=high
found 0 vulnerabilities
$ bash scripts/check-harness.sh
check-harness : VERT — 5 spec(s) « à faire », non vérifiée(s) : leurs AC seront exigés dès le premier test ou la première tâche cochée.
```

La 005 n'est plus signalée « à faire » : ses six AC sont exigés et cités. Bundle : 219,6 kB gzip
(216,7 kB à la fin de la 004, mesuré sur le même arbre remisé : +2,9 kB).

### P4 — Sabotages : chaque test neuf rougit quand on casse ce qu'il garde

Script : remplacement d'une ligne, test ciblé, restauration de la copie.

| # | Sabotage | Test rouge |
|---|---|---|
| S1 | nom du client toujours en texte | AC-47 — navigation avec « Clients » : le nom mène à sa fiche |
| S2 | nom du client toujours en lien | AC-47 — sans « Clients » (ARTISAN), (CUSTOMER) : 2 rouges |
| S3 | bouton « Nouvelle intervention » sans condition de navigation | AC-45 — sans l’entrée « Clients », pas de bouton |
| S4 | espace client sans `sort` | AC-46 — E1 avec sort=SCHEDULED_ASC… |
| S5 | `EMAIL_ALREADY_USED` non rattaché au champ | AC-44 — 409 (création et modification) : 2 rouges |
| S6 | champ « Adresse » sans libellé | AC-44, AC-45 — chaque champ … a un nom accessible |
| S7 | recherche de client sans temporisation | AC-45 — recherche temporisée |
| S8 | validation locale ignorée | AC-44 — saisie invalide … aucune requête |
| S9 | `disabled` retiré du bouton « Créer l’intervention » | AC-45 — double clic : une seule requête |
| S10 | `customerId` non transmis à E1 | AC-47 — fiche (E1 avec customerId) ; AC-47 — filtre client : 2 rouges |
| S11 | `disabled` retiré du bouton « Ajouter le client » | AC-44 — saisie valide : POST une seule fois (après correction, L13) |

### P5 — Stabilité sous charge (L5)

Premier essai : 3 exécutions de `npx vitest run` avec 4 processus `yes` : le test AC-45 « chercher, choisir,
créer » dépassait 5 s et ses restes faisaient rougir le suivant (L14). Découpé en deux tests (recherche
temporisée ; choix, création, arrivée sur le détail), puis :

```
$ for i in 1..6; npx vitest run   (4 × yes en parallèle)
      Tests  171 passed (171)    ×6
```

### P6 — Suite E2E contre la vraie pile (T08)

Pile démarrée après la fin des tests Maven de l'API (`docker ps` : aucun conteneur), une seule à la fois :
`POSTGRES_HOST_PORT=55432 docker compose -p posepilot-e2e --env-file .env.example up -d --build --wait`
(depuis `../posepilot-api`), Chromium, `workers: 1`, puis `down -v`.

Nouveaux tests (`e2e/clients.e2e.ts`) :
- **E2E 9** — `camille` : menu « Interventions, Clients, Artisans » ; validation locale visible ; client créé (`201`) ;
  même e-mail en majuscules → `409`, `detail` sous le champ e-mail ; « Nouvelle intervention » : recherche, choix,
  adresse préremplie, `201`, détail `INT-2026-00nn` « À planifier » ; lien vers la fiche, qui liste l'intervention ;
  aucune erreur de console ni violation CSP (seule trace admise : la ressource `409` voulue).
- **E2E 10** — `durand` : arrive sur `/my/interventions`, E1 avec `sort=SCHEDULED_ASC`, menu « Mes interventions »,
  lignes = exactement celles de « Mme Durand » vues par le magasin ; détail sans action ni lien vers la fiche ;
  URL de l'intervention d'un autre client → `404 NOT_FOUND`, `detail` affiché, aucune donnée.

Tests 004 adaptés (plan, écart 7) : E2E 1 (menus avec « Clients » ; client → « Mes interventions »), E2E 3 (le `403`
du client se prouve sur `/customers`, E1 lui étant ouvert).

Deux défauts trouvés au premier passage, corrigés : le libellé de la zone de recherche (« Rechercher un client »)
rendait `getByLabel('Rechercher')` ambigu → zone renommée « Filtrer les clients » (comme « Filtrer les
interventions ») ; E2E 10 lisait la table de la fiche avant l'arrivée de la liste générale → attente de la colonne « Client ».

```
$ npx playwright test --workers 1        (pile existante, deux fois)
  10 passed (18.5s)
  10 passed (18.6s)
$ down -v ; up -d --build --wait ; npx playwright test --workers 1   (pile neuve)
  ✓ E2E 9 … ✓ E2E 10 … ✓ E2E 1 … ✓ E2E 8
  10 passed (20.4s)
```

Sabotage de l'image (une `<img>` externe sur « Clients », nom du client toujours en lien), image reconstruite :

```
  ✘ E2E 9 — … aucune erreur ni violation CSP
    + "error: CSP: img-src https://example.com/sabotage.png"
  ✘ E2E 10 — … Error: expect(locator).toHaveCount(expected) failed   (lien « Mme Durand » présent)
```

Image reconstruite depuis le code sain avant les exécutions vertes ci-dessus.

Captures (`E2E_CAPTURES=1`, Chromium 1280×720, pile réelle) : [10](../../docs/captures/10-clients.png) liste des
clients · [11](../../docs/captures/11-client-validation.png) validation sous les champs ·
[12](../../docs/captures/12-nouvelle-intervention.png) nouvelle intervention ·
[13](../../docs/captures/13-intervention-creee.png) intervention créée ·
[14](../../docs/captures/14-fiche-client.png) fiche client · [15](../../docs/captures/15-fiche-client-modification.png)
modification · [16](../../docs/captures/16-espace-client.png) espace client ·
[17](../../docs/captures/17-espace-client-detail.png) détail en lecture seule. Prises sur une pile déjà utilisée :
la liste des clients montre deux clients « Client E2E … » d'exécutions précédentes.

Contrat : recopié par l'orchestrateur pendant le travail (filtres ignorés hors `ADMIN`/`STORE`, année de la
référence) ; `cmp` avec celui de l'API : identique ; aucun effet sur le front (l'espace client n'envoie pas de filtre).

Commande complète finale :

```
$ npm run lint && npm run typecheck      (0 erreur)
 Test Files  23 passed (23)
      Tests  171 passed (171)
dist/assets/index-IBZIwK0P.js   716.73 kB │ gzip: 219.56 kB
sri : VERT — empreintes vérifiées sur 2 ressource(s) de dist/index.html
found 0 vulnerabilities
check-harness : VERT — 5 spec(s) « à faire » (006 à 010)
```
