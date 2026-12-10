# Suivi 010 — Tableau de bord et planning des intervenants (front)

Spec : [spec.md](spec.md) · Plan : [plan.md](plan.md) · Tâches : [tasks.md](tasks.md)

Journal de reprise de cette spec. Mis à jour **après chaque étape**, avant la suivante.
Une étape n'est cochée qu'avec sa preuve plus bas.

## État courant

- **Phase** : **à coder**, implémentation terminée et prouvée : unitaires (AC-75 à AC-80) et E2E sur pile neuve (P5 à P7).
- **Dernière action** (2026-12-10) : T08, T09 ; E2E 20 et E2E 21 vus rouges par sabotage ; 21/21 sur pile neuve ; captures 50 à 55.
- **Prochaine action** : revue, commit (orchestrateur) ; statut « livrée ».
- **Commande de vérification à relancer** : `npm run lint && npm run typecheck && npm test && npm run build && npm audit --audit-level=high && bash scripts/check-harness.sh` ; E2E : pile **neuve**.
- **Bloquant** : aucun.

## Étapes

- [x] 2026-12-09 — A01 : spec, plan, tâches rédigés ; contrat version 3 en place ; harnais vert, spec signalée « à faire »
- [x] 2026-12-10 — statut « à coder » ; 44 tests écrits d'abord et vus rouges (P1)
- [x] 2026-12-10 — T01 à T07 : types, libellés, formats, tableau de bord, charge, planning, cellules, accessibilité, accueil ; verts (P2)
- [x] 2026-12-10 — sabotages S1 à S12 : chacun fait rougir le test qu'il vise (P3)
- [x] 2026-12-10 — commande complète, bundle, audit, harnais (P4)
- [x] 2026-12-10 — contrat E40 mis à jour (`heldBy` null pour un ARTISAN) : test AC-78/AC-80 ajouté **après** le code (déjà correct), prouvé par le sabotage S13 seulement
- [x] 2026-12-10 — T08 : E2E 20 et E2E 21 ; sabotages E2E ; suite complète sur pile neuve ; captures (P5 à P7)
- [x] 2026-12-10 — T09 : `AGENTS.md`, leçons L26 et L27, `tasks/todo.md`

## Preuves

**Source du contrat** : `docs/contrat-api.md` (v3, identique à `../posepilot-api/docs/contrat-api.md`, `cmp` vide) :
§1 (`SlotState`, semaine du lundi au dimanche), §2 (`Dashboard`, `Planning`, `heldBy` de `Hold` : chaîne), §3.7 (E39, E40),
§6.3 (E39 : `ADMIN`, `STORE` ; E40 : + `ARTISAN` « sa ligne »). Le contrat n'a pas été modifié ; aucune erreur trouvée.
Bibliothèques lues dans leurs types : `LinearProgress` (MUI 9.6, `value` 0 à 100, props restantes posées sur la racine
`role="progressbar"`, donc `aria-label` et `aria-valuetext`), `TableCell` (`scope` explicite prioritaire sur le `col` par
défaut d'un en-tête), `Intl.NumberFormat('fr-FR', { style: 'percent' })` (sortie lue : `75 %`).

**P1 — rouge d'abord.** Après passage du statut à « à coder », tests écrits, modules réduits à des souches (exports vides) :
`npx vitest run` → `Tests  49 failed | 402 passed (451)` ; `Test Files  8 failed | 34 passed (42)`. Les 49 rouges : les 44
nouveaux, plus 5 tests existants dont l'attendu change par la spec (« Ce qui change » : AC-38, navigation et accueil).
Raisons lues : `Unable to find role="region" and name "Interventions"`, `expected 5 to be greater than or equal to 8` (test
de source), attendus de format et de liste blanche. Un attendu était faux : `formatPercent` rend `75 %` (U+00A0), pas
U+202F ; corrigé dans le test après lecture de la sortie d'Intl (leçon L26).

Tests existants dont l'attendu a changé (aucune assertion retirée, `git diff -- '*.test.*'`) :
- `navigation.test.ts`, `Layout.test.tsx` (menus STORE, ADMIN, ARTISAN ; accueil du magasin `/interventions` → `/dashboard`,
  remplacé par un test « STORE et ADMIN arrivent sur le tableau de bord » et complété par « ARTISAN arrive sur Mes
  rendez-vous ; E39 n'est pas appelé »), `MyAppointmentsPage.test.tsx` (menu ARTISAN) ;
- `InterventionListPage.test.tsx` AC-14 : 14 → 16 tabulations (deux entrées de menu de plus avant la liste) ;
- `Layout.test.tsx` AC-71 (boucle des rôles sur `/`) : réponse simulée de E39 ajoutée, l'accueil du magasin l'appelle.

**Régression trouvée par les tests existants** : AC-20 (`InterventionDetailPage.test.tsx`) cherchait « ← Interventions » ; le
retour du détail prenait la **première** entrée du menu, devenue « Tableau de bord ». Corrigé dans `InterventionDetailPage`
(entrée de la liste des interventions par son adresse, sinon la première) ; sabotage S10 ; leçon L26.

**P2 — vert.** `npx vitest run` → `Test Files  42 passed (42)` ; `Tests  451 passed (451)` (407 + 44). Trois passes des fichiers
de la spec pendant les tests Maven du back (machine chargée) : `Tests  53 passed (53)` ×3.

**P3 — sabotages unitaires** (code modifié, tests relancés, code restauré) :

| # | Sabotage | Rouge |
|---|---|---|
| S1 | taux recalculé `accepted / (accepted + refused + expired)` | 3 (AC-75 : null, incohérent, test de source) |
| S2 | état déduit de `intervention` au lieu de `state` | 1 (AC-78, réponse contradictoire) |
| S3 | nom accessible de la cellule retiré | 1 (AC-79) |
| S4 | `weekStart` accepté sans contrôle du lundi | 2 (AC-77) |
| S5 | accueil du magasin = « Interventions » | 5 (AC-38, AC-80) |
| S6 | barre affichée à `0 / 0` | 1 (AC-76) |
| S7 | `trade` envoyé par « Mon planning » | 1 (AC-80) |
| S8 | lignes du planning triées localement | 1 (AC-77, ordre reçu) |
| S9 | total des statuts affiché (`Object.values(...).reduce`) | 2 (AC-75 : incohérent, test de source) |
| S10 | retour du détail = première entrée du menu | 1 (AC-20) |
| S11 | `scope="colgroup"` retiré des jours | 1 (AC-79) |
| S12 | `dangerouslySetInnerHTML` pour le nom de l'intervenant | 1 (AC-78) ; ESLint `react/no-danger` aussi |

**P4 — commande complète.**
- `npm run lint` : vert. `npm run typecheck` : vert (`tsc -b`, E2E compris).
- Tests : `Tests  451 passed (451)`.
- Build : `dist/assets/index-*.js 799.46 kB │ gzip: 242.05 kB` ; même mesure sur `HEAD` (arbre de travail temporaire) :
  `783.45 kB │ gzip: 237.76 kB`, soit **+4,3 kB gzip** (+16 kB brut) pour deux écrans et `LinearProgress`. Aucune
  dépendance ajoutée, aucune bibliothèque de graphiques. `sri : VERT — empreintes vérifiées sur 2 ressource(s)`.
- `npm audit --audit-level=high` : `found 0 vulnerabilities`.
- Harnais : `check-harness : VERT` (contrôle 7 ajouté : espaces insécables littérales, vu rouge sur `e2e/devis.e2e.ts`
  existant et sur un fichier jetable, vert après échappement).

**S13** : `« par … »` affiché sans tester `heldBy !== null` → 1 rouge (AC-78, AC-80 : HELD sans détenteur). Total final :
`Tests  452 passed (452)`.

**P5 — pile E2E.** `docker ps` vide, aucun processus Maven (`ps aux | grep '[s]urefirebooter'` vide ; leçon L27).
`POSTGRES_HOST_PORT=55432 docker compose -p posepilot-e2e --env-file .env.example up -d --build --wait --wait-timeout 600` :
cinq services `Healthy` en 73 s, volume créé à la minute même (pile neuve). E2E 20 et E2E 21 verts du premier coup
(`2 passed (4.5s)`). Première suite complète : `5 failed | 16 passed` : E2E 9, 11, 12, 13, 15 vérifiaient l'ancien menu
(`navEntries` : sans « Tableau de bord », « Planning », « Mon planning ») ; attendus mis à jour comme dans l'E2E 1, aucune
assertion retirée.

**P6 — E2E vus rouges par sabotage** (image du front reconstruite avec le sabotage, code restauré avant la mesure) :
- « Prêtes à planifier » affiché `readyToSchedule + 1` et « Mon planning » retiré du menu de l'ARTISAN : E2E 20 rouge
  (`- "3" + "4"` : écran ≠ E39) et E2E 21 rouge (`- "Mon planning"`).
- `flexWrap` retiré de la barre : E2E 20 rouge, `page à 768 px … Expected: <= 0 Received: 126` (la page déborde).

**P7 — suite complète sur pile neuve.** `down -v`, `up`, `E2E_CAPTURES=1 npx playwright test --workers=1 --project=chromium` :
**`21 passed (1.3m)`** (E2E 1 à 21). Deux retouches visuelles ensuite (premier filet du tableau de bord en double, colonnes
du planning à largeur égale par `table-layout: fixed`) : captures refaites par E2E 20 et 21 sur pile neuve (`2 passed`), puis
suite complète une dernière fois sur pile neuve : **`21 passed (1.3m)`**. `down -v` ; `docker ps` vide.
Anciennes captures remises (`git checkout -- docs/captures/`) ; nouvelles, pile neuve, animations désactivées :
`50-tableau-de-bord`, `51-planning-semaine`, `52-planning-768`, `53-planning-375`, `54-tableau-de-bord-375`, `55-mon-planning`.
À 375 px la barre passe sur trois lignes, la page ne déborde pas, la table défile seule (capture 53, assertion de l'E2E 20).
