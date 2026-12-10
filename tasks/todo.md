# Todo — posepilot-front

Vue d'ensemble du dépôt. Le détail et les preuves d'une spec sont dans son `tracking.md`.

## Feuille de route — contrat version 3 (specs 004 à 010)

Rédigé par l'architecte le 2026-12-09. **Rien n'est codé** : specs, plans, tâches et contrat
seulement, en attente de validation par Momar. Ordre d'implémentation = ordre des numéros ;
back et front d'une même spec en parallèle (le contrat `docs/contrat-api.md`, version 3, est
déjà la copie de celui du back).

| Spec | Dossier (front) | Dossier (API) | AC (front) | AC (API) | Écrans | Endpoints | Dépend de |
|---|---|---|---|---|---|---|---|
| 004 Connexion, rôles | `specs/004-securite-roles/` | `specs/004-securite-roles/` | AC-34 à AC-42 | AC-36 à AC-46 | connexion, déconnexion, menu selon le rôle | E10 | 003 |
| 005 Clients, création d'intervention | `specs/005-clients-interventions/` | `specs/005-clients-interventions/` | AC-43 à AC-48 | AC-47 à AC-54 | clients, nouvelle intervention, espace client | E11 à E15 | 004 |
| 006 Intervenants, onboarding | `specs/006-intervenants-onboarding/` | `specs/006-intervenants-onboarding/` | AC-49 à AC-56 | AC-55 à AC-67 | invitation, fiche et contrôle du dossier, espace intervenant (profil, rendez-vous) | E16 à E24 | 004 |
| 007 Devis | `specs/007-devis/` | `specs/007-devis/` | AC-57 à AC-64 | AC-68 à AC-80 | liste, brouillon, envoi, vue client (accepter, refuser) | E25 à E31 | 005 |
| 008 Disponibilités | `specs/008-disponibilites/` | `specs/008-disponibilites/` | AC-65 à AC-70 | AC-81 à AC-90 | modèle hebdomadaire, indisponibilités, conflit | E32 à E35 | 006 |
| 009 Notifications | `specs/009-notifications/` | `specs/009-evenements-notifications/` | AC-71 à AC-74 | AC-91 à AC-100 | pastille, liste | E36 à E38 | 004 |
| 010 Tableau de bord, planning | `specs/010-tableau-de-bord-planning/` | `specs/010-tableau-de-bord-planning/` | AC-75 à AC-80 | AC-101 à AC-106 | tableau de bord, planning de la semaine, accueil selon le rôle | E39, E40 | 007, 008 |

Correspondance avec l'existant : front 001 ↔ API 001 ; front 002 ↔ API 002 ; front 003
(Material UI) n'a pas de pendant côté API (qui n'a donc pas de `specs/003-*`). À partir de
004, un même numéro désigne la même fonctionnalité des deux côtés ; seul le nom du dossier
009 diffère (Kafka et l'outbox sont invisibles du front). Les numéros `AC-xx` sont propres à
chaque dépôt.

- [x] Contrat version 3 recopié du back, identique octet pour octet (2026-12-09)
- [x] Sept specs rédigées (spec, plan, tâches, suivi « à faire »)
- [x] `AGENTS.md` : §2, §4 quinquies (connexion, rôles, droits), §4 sexies, §5 (règles 7 et 8)
- [x] Harnais : spec « à faire » signalée, essayé dans les deux sens ; vert
- [ ] **Validation de Momar** : les specs, et les six décisions ⚠ ci-dessous
- [ ] 004 → 010, dans l'ordre (004 à 008 codées et prouvées de bout en bout ; statut « livrée » à poser après revue)

### Décisions tranchées par l'architecte (2026-12-09)

Une ligne, une raison. Celles qui engagent le métier ou le périmètre sont marquées **✔ validée par Momar le 2026-12-09** :
Momar les confirme avant le codage de la spec concernée.

| # | Décision | Raison | Spec |
|---|---|---|---|
| D1 | Numéros de spec alignés dans les deux dépôts à partir de 004 (l'API n'a pas de 003) | un numéro = une fonctionnalité, des deux côtés | toutes |
| D2 | Sept specs (004 à 010) au lieu de cinq : « clients » et « intervenants » séparés, « disponibilités » à part | l'onboarding et les disponibilités ajoutés en cours de cadrage rendaient 005 trop grosse pour une revue | toutes |
| D3 | Lien compte ↔ fiche par `sub` dans la base de l'API (`user_sub`), pas par une revendication du jeton | une seule source d'autorisation, testable sans Keycloak, rien à configurer dans le profil utilisateur | 004 |
| D4 | Ressource d'un autre → `404` ; rôle insuffisant → `403` | identifiants consécutifs : un `403` révélerait lesquels existent ; la matrice, elle, est publique | 004 |
| D5 | Matrice des rôles écrite une fois dans `SecurityConfig`, pas d'annotations dispersées | lisible en regard du contrat §6.3, un test l'épuise | 004 |
| D6 | `ADMIN` et `STORE` ont les mêmes droits sur l'API | un seul magasin ; la distinction sert au menu et aux évolutions | 004 |
| D7 | Bibliothèque OIDC du front : `oidc-client-ts` 3.5.0 ; jetons en mémoire | OIDC standard, PKCE par défaut, renouvellement sans iframe (CSP : `connect-src` seulement) ; repli `keycloak-js` 26.2.5 | 004 |
| D8 | Keycloak sur sa propre origine (`localhost:8081`), `connect-src` l'autorise ; origine figée à la construction de l'image | le plus simple en local ; montée en gamme : gabarit nginx + `envsubst` | 004 |
| D9 | Mots de passe des comptes de démonstration et de l'administrateur Keycloak lus dans l'environnement | aucun secret dans le dépôt, même factice dans le realm | 004 |
| D10 | `customerName` conservé dans le contrat, `customerId` ajouté ; reprise : un client par nom distinct | pas de rupture pour le front ; la migration n'invente pas de coordonnées (homonymes fusionnés, assumé) | 005 |
| D11 | Lien compte ↔ client par les données de démonstration seulement | pas d'invitation client demandée ; l'invitation existe pour les intervenants (D15) | 005 |
| D12 | **✔ validée par Momar le 2026-12-09** — `trade` devient `trades[]` (plusieurs métiers par intervenant) | « les métiers sont déclarés » ; rupture du contrat v2 portée par la seule spec 006 | 006 |
| D13 | Artisans repris : `EMPLOYEE`, onboarding `ACTIVE` | seule valeur qui n'exige pas un SIRET inconnu ; rien ne casse en planification ; corrigible par E17 | 006 |
| D14 | **✔ validée par Momar le 2026-12-09** — Pièces d'onboarding : métadonnées et date d'expiration, **sans téléversement** | un téléversement sûr (type vérifié par contenu, antivirus, stockage cloisonné) est une spec à lui seul et n'ajoute rien au parcours démontré | 006 |
| D15 | **✔ validée par Momar le 2026-12-09** — Compte Keycloak créé par un administrateur dans Keycloak ; l'intervenant lie son compte par un code d'invitation à usage unique | l'API ne détient aucun secret d'administration de Keycloak ; le code prouve que le compte est celui de l'invité | 006 |
| D16 | `active` conservé à côté de `onboardingStatus` ; planifiable = les deux | pas de sixième état « suspendu » à inventer | 006 |
| D17 | **✔ validée par Momar le 2026-12-09** — Planifier exige un devis accepté (étape 5 de E4 et E8) | règle du métier, parcours complet à quatre rôles ; coût borné : une étape, une fabrique de test, une reprise en `V8` (devis de reprise à montant nul) | 007 |
| D18 | `STORE` et `ADMIN` peuvent accepter ou refuser un devis pour le client | un client sans compte ne doit pas bloquer la planification (conséquence de D17) | 007 |
| D19 | Expiration d'un devis lue (statut effectif), jamais écrite par une tâche | même principe que les holds ; rien à purger, rien à rater | 007 |
| D20 | TVA par taux sur la base cumulée, arrondi demi vers le haut ; totaux non stockés | règle usuelle de facturation ; une seule source de calcul | 007 |
| D21 | **✔ validée par Momar le 2026-12-09** — Personne ne force une indisponibilité sur un créneau réservé (ni `STORE`, ni `ADMIN`) | forcer laisserait un rendez-vous avec un intervenant absent et un client non prévenu ; le magasin déplanifie d'abord (liste `conflicts`) | 008 |
| D22 | Verrou pessimiste sur la ligne de l'artisan pour E4, E8, E33, E34 | deux tables : aucun index ne peut tenir l'invariant ; l'optimiste ferait de faux `409` entre créneaux différents | 008 |
| D23 | Indisponibilités par période ; modèle par défaut lundi-vendredi | un congé = une ligne ; la planification marche sans réglage | 008 |
| D24 | Outbox par scrutation (1 s), un topic, une partition ; consommateur dans l'API, module `notification` | une instance ; idempotence par `processed_event` ; montée en gamme : `SKIP LOCKED` ou Debezium | 009 |
| D25 | Notifications interrogées toutes les 30 s, pas de temps réel ; message écrit en français par le serveur | pas de nouvelle surface (WebSocket, CSP) ; même règle que `detail` | 009 |
| D26 | Événements d'onboarding ajoutés aux six demandés (soumis, validé, refusé) | l'intervenant et le magasin en ont besoin ; même mécanique, coût marginal | 009 |
| D27 | **✔ validée par Momar le 2026-12-09** — « À planifier cette semaine » rendu par `readyToSchedule` (devis accepté, pas encore planifiée) et `scheduledThisWeek` | une intervention non planifiée n'a pas de date : « cette semaine » ne peut porter que sur les rendez-vous | 010 |
| D28 | Harnais : une spec « à faire » est signalée et non exigée ; l'exemption tombe au premier AC cité ou à la première tâche cochée | sept specs d'avance ne doivent pas rougir la CI ; essayé dans les deux sens (ci-dessous) | harnais |

### Risques

- **Volume** : sept specs, 71 critères côté API et 47 côté front, six migrations. Ordre de
  grandeur : 004 et 009 sont les plus longues (infrastructure neuve), 006 et 007 les plus
  larges (règles). S'il faut couper : 010 puis 009 se retirent sans toucher au reste ; D17
  se retire de 007 sans toucher au reste.
- **Versions lues le 2026-12-09, non essayées** : Keycloak 26.8.2 (quay.io), `apache/kafka`
  4.4.0 (Docker Hub), `spring-kafka` 4.2.0 et Spring Security 7.2.0 (BOM Spring Boot 4.2.0 du
  dépôt Maven local), Testcontainers 2.0.5, `oidc-client-ts` 3.5.0 (dernière publication :
  mars 2026, à surveiller), `keycloak-js` 26.2.5. Les API exactes (propriétés du resource
  server en Boot 4.2, substitution `${VAR}` à l'import d'un realm, Jackson 3, `KafkaContainer`
  de Testcontainers 2) sont **à lire dans la doc avant de coder** : chaque plan le demande (L2).
- **Tests existants** : 004 (jeton par défaut), 006 (`trades`, onboarding), 007 (devis accepté),
  008 (disponibilités) touchent tous aux fabriques de test. Chaque plan impose le même garde :
  adapter la fabrique, revoir les tests d'origine verts, **puis** écrire le premier test neuf.
- **Durée des tests** : deux conteneurs de plus (Keycloak ≈ 20 à 40 s de démarrage, Kafka) ;
  ils sont isolés dans des classes dédiées, le reste n'attend aucun des deux.
- **Démonstration locale en HTTP**, Keycloak en `start-dev`, origine figée dans la CSP : à dire
  tel quel dans le README ; ce n'est pas une configuration de production.
- **Données personnelles** : la base porte des coordonnées de clients à partir de 005 ; le rôle
  MCP en lecture seule les voit (jeu fictif seulement, AGENTS §7).

### Harnais : spec « à faire » (2026-12-09)

`check-harness.sh` (contrôle 2 ter) signale une spec dont le statut est `**à faire**` sans
exiger ses AC, et l'écrit dans son verdict. Essayé sur une copie jetable des deux dépôts :

| Essai | Résultat |
|---|---|
| État livré (sept specs « à faire ») | `VERT — 7 spec(s) « à faire », non vérifiée(s)` (code 0), dans les deux dépôts |
| Un test cite un seul AC d'une spec laissée « à faire » | `ROUGE` : « dit à faire alors que l'implémentation a commencé », puis chaque autre AC exigé |
| Une tâche `T` cochée, statut laissé « à faire » | `ROUGE`, même message |
| Statut passé à « à coder », aucun test | `ROUGE` : les 11 AC de la spec exigés |

Limite connue, dite telle quelle : du code écrit **sans** test qui cite un AC et **sans** tâche
cochée échappe à ce contrôle ; il n'échappe ni à la revue ni à la définition du « fini ».

## En cours

- [ ] **Spec 010 — Tableau de bord et planning** (`specs/010-tableau-de-bord-planning/`), statut « à coder »
  - [x] Tableau de bord (E39 : statuts, à planifier, devis et taux, charge en table + barre), planning (E40 : table semaine × demi-journées, légende, navigation de semaine par l'URL, filtre métier), « Mon planning », accueil selon le rôle (2026-12-10)
  - [x] AC-75 à AC-80 vus rouges puis verts ; 452 tests ; 13 sabotages ; aucun indicateur calculé (test de source) ; +4,3 kB gzip, aucune dépendance
  - [x] Suite E2E : E2E 20 (camille), E2E 21 (martin) vus rouges par sabotage ; 21/21 verts sur pile neuve ; captures 50 à 55
  - [ ] Revue, commit (orchestrateur) ; statut « livrée »

- [ ] **Spec 009 — Notifications** (`specs/009-notifications/`), statut « à coder »
  - [x] Lien « Notifications » de la barre (nombre de E37 interrogé toutes les 30 s, onglet visible, arrêt sur refus), écran paginé avec filtre « Non lues seulement », lecture (E38) et lien vers la cible (2026-12-10)
  - [x] AC-71 à AC-74 vus rouges puis verts ; 407 tests ; 13 sabotages ; stables sous charge ; horloge simulée (L24)
  - [x] Suite E2E : E2E 18 (camille envoie, la pastille de durand passe à 1 par Kafka et l'interrogation, lecture → 0), E2E 19 (acceptation → pastille du magasin ; lecture détournée → 404) ; 19/19 sur pile neuve avec Kafka ; captures 45 à 49
  - [ ] Revue, commit (orchestrateur) ; statut « livrée »

- [ ] **Spec 007 — Devis** (`specs/007-devis/`), statut « à coder »
  - [x] Liste des devis (magasin, « Mes devis » client), brouillon (éditeur de lignes), envoi, décision avec confirmation, bloc « Devis » et `schedulable` sur le détail d'intervention (2026-12-10)
  - [x] AC-57 à AC-64 vus rouges puis verts ; 337 tests ; 8 sabotages ; stables sous charge ; aucun montant calculé (garde de source)
  - [x] Suite E2E : E2E 13 (devis rédigé, envoyé, accepté par durand, planifié), E2E 14 (404 sur le devis d'un autre) ; 14/14 verts sur pile neuve ; captures 30 à 38
  - [ ] Revue, commit (orchestrateur) ; statut « livrée »

- [ ] **Spec 005 — Clients, création d'intervention, espace client** (`specs/005-clients-interventions/`), statut « à coder »
  - [x] Écrans « Clients » (liste, recherche, création), fiche (coordonnées, modification, interventions), « Nouvelle intervention » (choix ou création du client), filtre client, espace client (2026-12-09)
  - [x] AC-43 à AC-48 vus rouges puis verts ; 171 tests ; sabotages ; stables sous charge (L13, L14)
  - [x] Suite E2E : E2E 9 (camille), E2E 10 (durand, 404) contre la vraie pile, 10/10 verts dont pile neuve ; captures 10 à 17
  - [ ] Revue, commit (orchestrateur) ; statut « livrée »

- [ ] **Spec 004 — Connexion OIDC, rôles, limitation de débit** (`specs/004-securite-roles/`), statut « à coder »
  - [x] `oidc-client-ts` 3.5.0, jetons en mémoire, `/login`, `/auth/callback`, `/logout`, en-tête `Authorization`, `401` / `403` (2026-12-09)
  - [x] Menu selon `Me.roles` (E10), actions selon l'API ; CSP `connect-src` Keycloak ; AC-34 à AC-42
  - [x] Ajout demandé par Momar : limitation de débit nginx + `429` (AC-81), `AGENTS.md` §4 septies (OWASP)
  - [x] 118 tests, lint, typecheck, build, audit, harnais, image Docker (CSP, rafale `429`) — suivi P5 à P7
  - [x] Second ajout : SRI au build, `report-uri` vers E41, `X-Request-Id`, matrice OWASP sans « non couvert » (harnais, contrôle 6) — AC-82, 122 tests
  - [x] T19 : suite E2E Playwright `e2e/` (8 tests) contre la vraie pile, job CI `e2e` ; couvre T11 ; 3 défauts trouvés et corrigés (L12)

- [ ] **Spec 003 — Passage à Material UI et CSP à nonce** (`specs/003-material-ui/`)
  - [x] Spec (AC-30 à AC-33), plan, tâches, suivi ; MUI 9.6.0 + Emotion installés (2026-12-09)
  - [x] Thème unique `src/app/theme.ts`, `theme.css` et `Field.tsx` supprimés ; écrans en MUI
  - [x] CSP `style-src 'self' 'nonce-$request_id'` + `sub_filter`, cache Emotion à nonce ; prouvé par `curl` et navigateur
  - [x] Tout vert : 85 tests, lint, typecheck, build, audit, harnais, image Docker (T07)
  - [ ] Revue visuelle contre le vrai back (T09) ; bundle 197,5 kB gzip (+80 kB) à surveiller

- [ ] **Spec 002 — Rendez-vous par demi-journée et concurrence** (`specs/002-rendez-vous-concurrence/`)
  - [x] Spec (AC-15 à AC-29), plan, tâches, suivi rédigés ; contrat version 2 recopié dans `docs/contrat-api.md` (2026-12-09)
  - [x] `AGENTS.md` : §3 bis conventions de code, §4 ter réservations et concurrence, §4 quater validations
  - [x] Harnais adapté (contrat en fichier, unicité des AC, valeurs de `Trade`) et vu rouge, essayé dans les deux sens
  - [x] `Trade` en anglais, table de traduction unique, types au contrat version 2 (T20, T21, T01 à T03)
  - [x] Liste : créneau, recherche temporisée, filtres de date (T04 à T07)
  - [x] Détail : `version`, « modifiée entre-temps », créneau, holds (T08 à T12)
  - [x] Validation locale, erreurs serveur sous le champ, anti double soumission (T13 à T15)
  - [x] Tout vert : 81 tests, harnais, `docker build .` (T16, 2026-12-09)
  - [ ] Vrai back à deux onglets, revue d'interface en navigateur, clôture (T17 à T19)

## Livré (reste noté dans son suivi)

- [ ] **Spec 001 — Écrans de pilotage** (`specs/001-ecrans-pilotage/`)
  - [x] Spec, plan (design, contrat recopié), tâches et suivi rédigés (2026-12-09)
  - [x] Harnais posé : `AGENTS.md`, gardes, CI, `check-harness.sh` vu rouge (2026-12-09)
  - [x] Passage au code demandé par Momar (2026-12-09) ; validation formelle de la spec à confirmer
  - [x] T01 à T12, T13b, sécurité S01 à S06 (2026-12-09) — preuves P3 à P6 du suivi
  - [~] T13 revue design faite sur un faux back (P7) ; T14 harnais vert en local, CI non lancée
  - [ ] T15 — vérification contre le vrai back (attend `posepilot-api`)

## Ensuite (pistes, sans spec : ne pas coder)

Couvert désormais par une spec : création d'une intervention (005), authentification (004).

- Téléversement des pièces d'onboarding (demande une spec des deux côtés, décision D14).
- Origine de Keycloak et CSP réglées **à l'exécution** (`/config.json`) : depuis la revue du 2026-12-10, `connect-src`
  est déjà dérivé de `VITE_OIDC_AUTHORITY` **à la construction** (`scripts/nginx-conf.mjs`), même valeur que le bundle.
- Aperçu des totaux d'un devis avant enregistrement (demanderait un endpoint de simulation
  côté API : jamais un calcul local).
- Notifications en temps réel (SSE) ; « tout marquer comme lu ».
- Planifier depuis une cellule du planning ; vue mois.
- Écran « relevé terrain et synthèse IA ».
- Compte à rebours et renouvellement d'un hold, si 5 minutes se révèlent trop courtes.
- Tests de bout en bout (Playwright) contre le `docker compose` complet, Keycloak compris.
- Mode sombre.

## Suites à donner (revue de sécurité du 2026-12-10)

- [ ] **« Mes rendez-vous » cache une intervention `IN_PROGRESS` de la veille** : l'écran envoie `dateFrom` = aujourd'hui,
  donc une intervention démarrée hier et pas encore terminée disparaît de la liste de l'intervenant. Demande une
  **décision de contrat** (filtre « non terminées » côté API, ou `dateFrom` facultatif pour `IN_PROGRESS`) : ne pas
  contourner dans le front (aucune logique métier ici), ne pas changer le contrat depuis ce dépôt.
- [ ] Déploiement hors démo : TLS devant nginx, puis `set_real_ip_from` sur l'adresse du proxy seul (AGENTS.md §4 septies,
  ligne « limite de déploiement »).

## Revue

Point d'étape 2026-12-09 (clôture après T15) : trois écrans livrés, 34 tests, AC-01 à AC-14
cités ; écarts au plan listés en plan §8 « Écarts décidés » (token `--danger`, E6 dans
`shared`, ESLint 9 / TypeScript 6, fonte auto-hébergée, nginx non-root).

## Revue de clôture, spec 002 (2026-12-09)
- Livré : créneaux, version et `STALE_VERSION`, holds avec debounce et libération, anti double soumission, filtres `q` / Du / Au, validations locales et erreurs serveur sous le champ, `Trade` en anglais via `labels.ts`. 81 tests, harnais vert, vérification de bout en bout contre le vrai back (voir le `tracking.md` de la 002).
- Pistes : compte à rebours et renouvellement du hold ; authentification JWT (côté back) ; table en cartes sur mobile au lieu du défilement horizontal.
