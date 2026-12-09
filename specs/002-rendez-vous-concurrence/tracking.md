# Suivi 002 — Rendez-vous par demi-journée et concurrence (front)

Spec : [spec.md](spec.md) · Plan : [plan.md](plan.md) · Tâches : [tasks.md](tasks.md)

Journal de reprise de cette spec. Mis à jour **après chaque étape**, avant la suivante :
si la machine s'arrête maintenant, ce fichier dit exactement où reprendre. Une étape
n'est cochée qu'avec sa preuve plus bas.

## État courant

- **Phase** : front codé et testé (T01 à T16, T20, T21) ; **reste T17 à T19** (vrai back, revue d'interface en navigateur, clôture), à faire par l'orchestrateur.
- **Dernière action** (2026-12-09) : commande complète verte (81 tests), harnais vert, `docker build .` réussi, 11 sabotages vus rouges puis restaurés (P3 à P7).
- **Prochaine action** : T17 contre le vrai back (`docker compose up --build` depuis `posepilot-api`) : deux onglets, `StrictMode` sans double hold, `DELETE` via nginx ; puis T18 (captures).
- **Commande de vérification à relancer** : `npm run lint && npm run typecheck && npm test && npm run build && bash scripts/check-harness.sh && docker build .`
- **Bloquant** : aucun. Contrat non modifié (`docs/contrat-api.md` identique à celui du back : harnais vert).

## Étapes

- [x] 2026-12-09 — A01 : `spec.md`, `plan.md`, `tasks.md` rédigés ; contrat version 2 dans `docs/contrat-api.md` ; `AGENTS.md` complété (P1)
- [x] 2026-12-09 — Harnais adapté (contrat extrait, unicité des AC, valeurs de `Trade`) et essayé dans les deux sens (P2)
- [x] 2026-12-09 — Retours de code de Momar intégrés : `Trade` en anglais, DTO, validation au service, nommage, exception `artisan`
- [x] 2026-12-09 — T20, T21, T01 : `Trade` en anglais, table de traduction unique (`ACTION_LABELS` rapatrié, `features/interventions/labels.ts` supprimé), types et réponses simulées au contrat version 2 ; AC-29 vu rouge puis vert (P3)
- [x] 2026-12-09 — T02 : `client.ts` `DELETE`, `204`, `keepalive` ; test vu rouge (`api.delete is not a function`) puis vert (P3)
- [x] 2026-12-09 — T03 : `shared/ui/useDebouncedValue` testé à l'horloge simulée, vu rouge (bouchon sans délai) puis vert ; `SLOT_LABELS`, `formatSchedule`, `formatTime` (P3)
- [x] 2026-12-09 — T04 à T07 : créneau dans la table, liste blanche `q` / `dateFrom` / `dateTo`, recherche temporisée, filtres « Du » / « Au », intervalle invalide ; tests vus rouges avant le code (P4)
- [x] 2026-12-09 — T08 à T12 : créneau et `version` au détail, `StaleVersionNotice`, formulaire à créneau, `useSlotHold`, créneau tenu par un autre. **Code écrit avant les tests** : la morsure des tests est prouvée par sabotage (P5)
- [x] 2026-12-09 — T13 à T15 : `validation.ts` des deux features, formulaires `noValidate`, erreurs locales et serveur sous le champ, anti double soumission ; AC-26 vu rouge avant le code, le reste par sabotage (P4, P5)
- [x] 2026-12-09 — T16 : commande complète, harnais et `docker build .` verts (P6) ; test instable trouvé sous charge et corrigé (P7)
- [ ] T17 — vrai back à deux onglets : **non fait** (consigne : l'orchestrateur s'en charge)
- [ ] T18 — revue d'interface en navigateur, captures : **non faite**
- [ ] T19 — clôture : leçon L5 ajoutée, `tasks/todo.md` à jour ; revue finale après T17 et T18

## Preuves

### P1 — 2026-12-09 — `bash scripts/check-harness.sh` : ROUGE (attendu)

État de départ voulu : aucun test ne cite encore les AC de la 002, et le code porte encore
les anciennes valeurs de `Trade`. Les AC de la 001 restent
cités (aucune ligne pour eux). Le contrat est identique dans les deux dépôts (aucune ligne
`contrat`). Code de retour : 1.

```
ECHEC : AC-15 (specs/002-rendez-vous-concurrence/spec.md) n'est cité par aucun test.
ECHEC : AC-16 (specs/002-rendez-vous-concurrence/spec.md) n'est cité par aucun test.
ECHEC : AC-17 (specs/002-rendez-vous-concurrence/spec.md) n'est cité par aucun test.
ECHEC : AC-18 (specs/002-rendez-vous-concurrence/spec.md) n'est cité par aucun test.
ECHEC : AC-19 (specs/002-rendez-vous-concurrence/spec.md) n'est cité par aucun test.
ECHEC : AC-20 (specs/002-rendez-vous-concurrence/spec.md) n'est cité par aucun test.
ECHEC : AC-21 (specs/002-rendez-vous-concurrence/spec.md) n'est cité par aucun test.
ECHEC : AC-22 (specs/002-rendez-vous-concurrence/spec.md) n'est cité par aucun test.
ECHEC : AC-23 (specs/002-rendez-vous-concurrence/spec.md) n'est cité par aucun test.
ECHEC : AC-24 (specs/002-rendez-vous-concurrence/spec.md) n'est cité par aucun test.
ECHEC : AC-25 (specs/002-rendez-vous-concurrence/spec.md) n'est cité par aucun test.
ECHEC : AC-26 (specs/002-rendez-vous-concurrence/spec.md) n'est cité par aucun test.
ECHEC : AC-27 (specs/002-rendez-vous-concurrence/spec.md) n'est cité par aucun test.
ECHEC : AC-28 (specs/002-rendez-vous-concurrence/spec.md) n'est cité par aucun test.
ECHEC : AC-29 (specs/002-rendez-vous-concurrence/spec.md) n'est cité par aucun test.
ECHEC : valeur française de Trade dans src/features/artisans/pages/ArtisansPage.test.tsx (KITCHEN, BATHROOM, CARPENTRY, FLOORING).
ECHEC : valeur française de Trade dans src/shared/api/types.ts (KITCHEN, BATHROOM, CARPENTRY, FLOORING).
ECHEC : valeur française de Trade dans src/test/fixtures.ts (KITCHEN, BATHROOM, CARPENTRY, FLOORING).
check-harness : ROUGE
(code de retour : 1)
```

### P2 — 2026-12-09 — Le harnais modifié, essayé dans les deux sens

Sur une copie jetable des deux dépôts (hors dépôt, sans `.git`, `.env`, `target`, `node_modules`) :

| Essai | Résultat |
|---|---|
| État de départ | ROUGE des deux côtés (code 1) |
| Un fichier de test factice cite tous les AC de la 002, anciennes valeurs de `Trade` remplacées, repositories renommés | `check-harness : VERT` des deux côtés (code 0) ; `artisan` présent dans 49 fichiers, jamais signalé |
| Un caractère ajouté à la copie du contrat du front | `ECHEC : le contrat diffère…` dans **les deux** dépôts |
| `docs/contrat-api.md` retiré du back | `ECHEC : docs/contrat-api.md manquant ou vide` (+ liens d'`AGENTS.md`) |
| Marqueurs `CONTRAT` remis dans un `plan.md` | `ECHEC : … contient un bloc CONTRAT : le contrat ne vit que dans docs/contrat-api.md` |
| `**AC-05 — …**` défini une seconde fois dans la spec 002 | `ECHEC : AC-05 est défini par plusieurs specs` |
| Un AC de la 002 retiré du test factice | 1 `ECHEC`, code 1 |
| `"CUISINE"` dans un fichier de `src/` (front), `"SALLE_DE_BAIN"` dans `src/main` (back) | 1 `ECHEC : valeur française de Trade…` par dépôt |
| Anciennes valeurs aux seuls endroits tolérés (`V4__…sql`, `src/test/resources/db/legacy/`, `labels.ts`) | VERT : pas de faux positif |
| `SlotHoldRepository holds` à côté d'un `slotHoldRepository` (back) | 1 `ECHEC : nommage`, le bien nommé n'est pas signalé |
| Défauts retirés | VERT des deux côtés |

Non essayé : le harnais en CI (pas de dépôt distant joué), et le contrôle 5 des migrations
(inchangé depuis la 001, où il a été essayé).

### P3 — 2026-12-09 — Socle : tests vus rouges, puis verts

| Test | Rouge (avant le code) | Vert |
|---|---|---|
| `ArtisansPage.test.tsx` (AC-11, AC-12, AC-29) | `expected [ '', '', '', '' ] to deeply equal [ 'Cuisine', 'Salle de bain', …(2) ]` ; `Tests  3 failed \| 4 passed (7)` | `Tests  7 passed (7)` |
| `client.test.ts` (AC-20, `DELETE`) | `TypeError: api.delete is not a function` ; `Tests  1 failed \| 4 passed (5)` | `Tests  5 passed (5)` |
| `useDebouncedValue.test.ts` (AC-23, AC-20), bouchon `return value` | `AssertionError: expected 'ab' to be 'a'` ; `Tests  3 failed (3)` | `Tests  3 passed (3)` |

### P4 — 2026-12-09 — Liste, validations : tests vus rouges, puis verts

`npx vitest run src/features/interventions` avant le code : `Tests  13 failed | 23 passed (36)`, dont
`Unable to find a label with the text of: Rechercher`, `expected [ '15/12/2026', '15/12/2026', '—' ] to deeply equal [ '15/12/2026 matin', …(2) ]`,
`Failed to resolve import "./validation"`. Après le code : `listParams` + `validation` `Tests  12 passed (12)`, liste `Tests  18 passed (18)`.
`ArtisansPage.test.tsx` (AC-26) avant le code : `Tests  2 failed | 9 passed (11)` (`toHaveAccessibleDescription()`), après : `Tests  13 passed (13)`.

### P5 — 2026-12-09 — Sabotages : chaque garde cassée fait rougir ses tests

Script hors dépôt (copie de chaque fichier, une modification, tests ciblés, recopie) ; après la campagne,
`diff -r src <copie d'avant>` : `src identique après restauration`.

| Sabotage | Tests rouges |
|---|---|
| S1 debounce : `useDebouncedValue` rend la valeur sans attendre | 7 : les 3 du hook, AC-23 (liste : un appel par touche), AC-19, AC-20 (rafale), AC-21 — `Tests  7 failed \| 46 passed (53)` |
| S2 double soumission : ni `disabled` ni garde (planification, statut, artisan) | 3 : les trois AC-22 — `Tests  3 failed \| 40 passed (43)` |
| S3 `version: 0` envoyée à E3 et E4 | AC-07, AC-09, AC-16, AC-17, AC-18 — `Tests  5 failed \| 27 passed (32)` |
| S4 `STALE_VERSION` traité comme une erreur ordinaire | les deux AC-18 |
| S5 hold non libéré au démontage | les deux AC-20 (« Fermer », quitter la page) |
| S6 hold `409` : artisan gardé, E5 non redemandé | AC-21 (hold refusé) |
| S7 intervalle invalide : requête non suspendue | AC-25 |
| S8 validation locale de planification retirée | les deux AC-27 |
| S9 `DATE_IN_PAST` / `DATE_TOO_FAR` non routés sous le champ | AC-28 (planification) |
| S10 `slot` absent de E5 | AC-16 |
| S11 validation locale d'artisan retirée | les deux AC-26 |

### P6 — 2026-12-09 — Commande complète, harnais, Docker

```
$ npm run lint && npm run typecheck && npm test && npm run build
 Test Files  8 passed (8)
      Tests  81 passed (81)
✓ built in 479ms
(code de retour : 0, lint et typecheck sans sortie d'erreur)
$ bash scripts/check-harness.sh
check-harness : VERT
$ docker build -t posepilot-front:spec002 .
#18 naming to docker.io/library/posepilot-front:spec002 done
(code de retour : 0)
```
nginx : `location /api/` sans `limit_except` : `DELETE` est relayé par configuration ; constat réel à faire en T17.

### P7 — 2026-12-09 — Test instable trouvé sous charge, corrigé

Pendant le `docker build`, `AC-23 — q de l'URL…` a échoué une fois (`expected true to be false`, ligne 163) : le test
lisait le dernier appel E1 juste après le changement d'URL, avant que la requête ne parte. Reproduit 4 fois sur 6
sous charge CPU (4 × `yes`). Correction **dans le test** (l'assertion entre dans le `waitFor`), même motif corrigé
pour AC-24, AC-16, AC-17 et AC-21. Après : 6 exécutions complètes sous la même charge, `Tests  81 passed (81)` à chaque fois.
Leçon L5.

## Sources lues

- Vitest 5.1.2 : options d'horloge simulée (`toFake`, `shouldAdvanceTime`) dans `node_modules/vitest/dist/chunks/config.d.*.d.ts` ;
  `vi.useFakeTimers` / `vi.advanceTimersByTime` pour le hook ; `toFake: ['Date']` + `vi.setSystemTime` pour figer « aujourd'hui » dans le détail
  (les délais restent réels pour `waitFor`).
- user-event 14.6.14 : option `advanceTimers` (`dist/types/options.d.ts`) ; non utilisée, les tests d'écran tournent à l'horloge réelle
  (plan §8 l'autorise) et prouvent « aucun appel avant 300 ms » et « un seul appel après ».
- TanStack Query 5 (`query-core/build/modern/mutation.js`) : `execute` passe la mutation en `pending` de façon synchrone, avant tout `await` :
  `useIsMutating` et `isPending` sont donc à jour dès le clic (anti double soumission).
- React 19.3 : `useEffectEvent` disponible (`react.development.js`), utilisé pour lire les props courantes depuis un effet sans le relancer.


- État réel des deux dépôts au 2026-12-09 : `AGENTS.md`, specs 001 (plan, tâches, suivi, écarts), `tasks/`, code et tests.
- À lire par le développeur avant de coder (leçon « un contrat se lit ») : voir « Pièges connus » du plan.

## Anomalies rencontrées

- Test instable sous charge (P7), corrigé dans le test.
- `maxLength={100}` sur le nom d'artisan rendait impossible le cas « plus de 100 caractères » d'AC-26 : retiré (écart 3 du plan).

### Vérification de bout en bout par l'orchestrateur (2026-12-09, vers 16:00)
Stack complète (`docker compose down -v && up -d --build`, volume de démo neuf), appels faits à travers nginx (`localhost:3000`) :
- Demi-journée : Atelier Martin est exclu le 11/12 au matin (déjà pris) et proposé l'après-midi.
- Hold : INT-1 → 201 ; INT-4 sur le même créneau → 409 `SLOT_HELD`, et l'artisan disparaît d'`available-artisans` ; `DELETE` à travers nginx → 204, puis 204 encore (idempotent) ; l'artisan est de nouveau disponible.
- Collision réelle (2 `curl` en parallèle, même artisan et même créneau) : 1 × 200, 1 × 409 `ARTISAN_UNAVAILABLE`, et 1 seul rendez-vous en base.
- `STALE_VERSION` : la 2e transition avec la même version → 409.
- `dateFrom > dateTo` → 400 avec `field: dateTo` ; date à plus d'un an → 400 `DATE_TOO_FAR` ; `q=fourniér` trouve « Mme Fournier ».
- Navigateur : avec une page de détail périmée (un autre utilisateur a démarré l'intervention), « L’intervention a été modifiée entre-temps. » s'affiche, et « Recharger » montre « En cours » avec 2 lignes d'historique. Le formulaire pose 1 seul hold en base (pas de doublon en StrictMode, TTL d'environ 5 min), libéré à la fermeture (0 hold actif).
- Correctif d'interface : avec 5 filtres de largeur fixe 220px, le dernier passait à la ligne ; désormais `flex: 1 1 160px`. Captures dans `docs/captures/05..09`.

