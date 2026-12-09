# Suivi 003 — Passage à Material UI et CSP à nonce (front)

Spec : [spec.md](spec.md) · Plan : [plan.md](plan.md) · Tâches : [tasks.md](tasks.md)

## État courant

- **Phase** : T01 à T09 faits et prouvés.
- **Dernière action** (2026-12-09) : commande complète verte (85 tests), audit, harnais, image Docker, `curl` CSP, contrôle navigateur sous CSP.
- **Prochaine action** : `docker compose up --build` depuis `posepilot-api`, parcourir les trois écrans, captures.
- **Commande de vérification à relancer** : `npm run lint && npm run typecheck && npm test && npm run build && npm audit --audit-level=high && bash scripts/check-harness.sh && docker build -t posepilot-front:mui .` puis le contrôle `curl` de P5.
- **Bloquant** : aucun. Non commité (l'orchestrateur commite).

## Étapes

- [x] 2026-12-09 — T01 : spec, plan, tâches ; `@mui/material` 9.6.0, `@emotion/react` 11.14.0, `@emotion/styled` 11.14.1, `@emotion/cache` 11.14.0 ; sources lues (plan §1)
- [x] 2026-12-09 — T02 : AC-30, AC-31, AC-32 vus rouges pour la bonne raison (P1) ; AC-33 garde de non-régression, morsure prouvée par sabotage (P2)
- [x] 2026-12-09 — T03, T04, T05 : thème, cache à nonce, écrans en MUI ; 5 lignes de test adaptées au DOM (P3)
- [x] 2026-12-09 — T06 : nginx `sub_filter` + CSP à nonce ; AC-31 vert (P3)
- [x] 2026-12-09 — T07 : commande complète, audit, harnais (P4) ; image Docker, `curl`, navigateur (P5) ; bundle (P6)
- [x] 2026-12-09 — T08 : `AGENTS.md` (§3, §4, §4 bis, §4 quater, §5), leçons L6 et L7, `tasks/todo.md`
- [x] T09 — revue visuelle contre le vrai back : faite (section ci-dessous)

## Preuves

### P1 — tests rouges avant le code (`npx vitest run src/app`)

```
× AC-31 — … Expected: "style-src 'self' 'nonce-$request_id'"  Received: "default-src 'self'; script-src 'self'; style-src 'self'; …"
× AC-32 — … AssertionError: expected [ 'src/app/theme.css' ] to deeply equal []
× AC-30 — … Expected the element to have attribute:   (bouchon createCache sans nonce)
```

AC-31 a aussi été vu rouge une seconde fois sur un commentaire « 'unsafe-inline' » de
`nginx.conf` : commentaire reformulé, garde intacte (leçon L6).

### P2 — AC-33 mord (sabotage : libellé « Statut » retiré, puis restauré)

```
× AC-33 — chaque champ de la liste, des artisans et de la planification a un nom accessible
Error: expect(element).toHaveAccessibleName()
Tests  1 failed (1)          ← sabotage
Tests  1 passed (1)          ← restauré (git diff vide sur le fichier)
```

### P3 — tests des specs 001 et 002 adaptés, aucun affaibli

`git diff -- '*.test.tsx'` hors fichiers nouveaux : 5 lignes, remplacements un pour un.

```
- toHaveAttribute('aria-describedby', 'artisan-name-error')      + 'artisan-name-helper-text'
- toHaveClass('btn-primary') (×3, dont un .not)                  + toHaveClass('MuiButton-contained')
- getByText('Planifiée')).toHaveClass('badge')                   + toHaveClass('MuiChip-label')
```

`src/test/render.tsx` : `ThemeProvider` + `pointerEventsCheck: Never` (AC-22 : MUI met
`pointer-events: none` sur un bouton désactivé ; le clic part et la garde tient).
Listes déroulantes natives : `selectOptions`, `toHaveValue`, `tagName === 'SELECT'` (AC-14) inchangés.

### P4 — commande complète (2026-12-09)

```
$ npm run lint            → eslint . ; rc=0
$ npm run typecheck       → tsc -b ; rc=0
$ npm test                → Test Files  12 passed (12) · Tests  85 passed (85)
$ npm run build           → dist/assets/index-CEa2mCja.js 632.06 kB │ gzip: 197.53 kB · ✓ built
$ npm audit --audit-level=high → found 0 vulnerabilities
$ bash scripts/check-harness.sh → check-harness : VERT
```

85 = 81 tests des specs 001 et 002 + AC-30, AC-31, AC-32, AC-33.

### P5 — image Docker et CSP à nonce (AC-31)

`docker build -t posepilot-front:mui .` → `naming to docker.io/library/posepilot-front:mui done`,
puis `docker run -d -p 18080:80 posepilot-front:mui`. Nonce de l'en-tête et de la balise
`<meta property="csp-nonce">` du corps, requête par requête :

```
/                     | HTTP/1.1 200 OK | header=30e11659c2a133c1f3593e0e60fae2dd | meta=30e11659c2a133c1f3593e0e60fae2dd | equal=yes
/                     | HTTP/1.1 200 OK | header=e120f2535c7c6fc7d316c336c1ab1a3b | meta=e120f2535c7c6fc7d316c336c1ab1a3b | equal=yes
/interventions/3      | HTTP/1.1 200 OK | header=a2e9467c5d33aa2fd029aed285577e0a | meta=a2e9467c5d33aa2fd029aed285577e0a | equal=yes
/ (Accept-Encoding: gzip, Content-Encoding: gzip) | header=290db3e2f5ab8c70352859c2618652ae | meta=290db3e2f5ab8c70352859c2618652ae | equal=yes
```

`curl -I /` : `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'nonce-5fb0d134cdbcaf8b6e6857b51ddd68a8'; …; frame-ancestors 'none'`,
`nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy`, `Server: nginx`
(sans version) ; **ni `ETag` ni `Last-Modified`** (pas de `304` à nonce périmé). Le JS servi
(`application/javascript`) ne contient pas `__CSP_NONCE__` (0) : `sub_filter` ne touche que le HTML.

Navigateur (Chromium via Playwright, `http://localhost:18080/artisans`, sans API derrière) :
2 balises `style[data-emotion]`, 2 avec nonce, 162 règles CSS chargées, bouton « Ajouter
l'artisan » en `rgb(91, 45, 139)` (#5B2D8B), police « Plus Jakarta Sans » ; **0 erreur et 0
avertissement de console** (aucune violation CSP). Capture vérifiée à l'œil (barre, titre,
formulaire, chargement), non versionnée.

### P6 — taille du bundle

| | JS | gzip | CSS |
|---|---|---|---|
| Avant (spec 002) | 374,45 kB | 117,15 kB | 6,85 kB |
| Après (MUI) | 632,06 kB | 197,53 kB | 0,75 kB (fontes seules) |

Avertissement Vite « chunk > 500 kB » laissé visible. Cause principale et pistes : plan §6.

## Vérification de bout en bout par l'orchestrateur (2026-12-09)

Pile `docker compose up --build front`, vrai back et vraie base, Chromium (Playwright), 1366×820 puis 390×844.
- En-tête CSP servi : `style-src 'self' 'nonce-<32 hex>'`, sans `unsafe-inline`. Console : 0 avertissement ;
  une seule erreur, le 409 attendu du scénario « modifiée entre-temps ». Aucune violation CSP.
- Liste réelle (12 interventions), filtres Du/Au, recherche ; planification de INT-2026-0002 : date, créneau
  Matin, artisan disponible proposé par E5, hold affiché (« Créneau réservé pour vous jusqu'à … »), confirmation,
  statut Planifiée et historique mis à jour.
- INT-2026-0003, 14/12 matin : « Aucun artisan disponible sur ce créneau pour ce métier. »
- INT-2026-0001 ouverte, annulée entre-temps par l'API : clic → « L'intervention a été modifiée entre-temps. » + Recharger.
- Artisans : soumission vide → trois erreurs visibles sous les champs.
- Captures refaites : `docs/captures/01` à `09`.

Revue de l'orchestrateur sur le code de l'agent : `pointerEventsCheck: Never` était posé pour tous les tests ;
réduit aux trois tests AC-22 (option `clickThroughDisabled` de `renderAt`). Les 82 autres tests gardent le
contrôle, et passent : aucun élément de l'application n'est rendu inatteignable. 85/85 verts.
