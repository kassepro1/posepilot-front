# Plan 004 — Connexion OIDC, rôles et affichage selon le rôle (front)

Spec : [spec.md](spec.md) · Tâches : [tasks.md](tasks.md) · Suivi : [tracking.md](tracking.md) ·
Contrat : [docs/contrat-api.md](../../docs/contrat-api.md) (version 3, copie du back : ne pas la modifier ici)

Architecture de base : [plan 001](../001-ecrans-pilotage/plan.md) ; interface :
[plan 003](../003-material-ui/plan.md). Conventions imposées (rappel, [AGENTS.md](../../AGENTS.md)) :
code en anglais, libellés par `labels.ts` ; **aucune logique métier ni décision de droit dans
le front** ; validation locale = ergonomie ; pas de dépendance pour ce que la plateforme fait.

## 1. Bibliothèque OIDC (lue le 2026-12-09)

| Candidat | Version (registre npm) | Verdict |
|---|---|---|
| **`oidc-client-ts`** | 3.5.0 (publiée le 2026-03-13) | **retenue** |
| `react-oidc-context` | 3.3.1 | écartée : simple enrobage React de la précédente ; le routeur en mode data agit hors de React (loaders), un contexte n'apporte rien |
| `keycloak-js` | 26.2.5 (2026-10-27) | écartée : officielle et maintenue, mais propre à Keycloak ; ses contrôles de session par iframe demanderaient `frame-src` dans la CSP |

Pourquoi `oidc-client-ts` : OpenID Connect standard (le front ne dépend pas du fournisseur),
Authorization Code + PKCE par défaut, stockage des jetons remplaçable (mémoire),
renouvellement par jeton de rafraîchissement **sans iframe** (donc `connect-src` seulement),
une seule dépendance transitive (`jwt-decode`). Réserve : dernière publication il y a neuf
mois ; si le dépôt s'avère à l'arrêt à l'implémentation, repli sur `keycloak-js` (même
découpage : seul `src/shared/auth/oidc.ts` change). Avant de coder (leçon L1) : lire la doc
de la 3.5.0 (`UserManagerSettings`, `userStore`, `stateStore`, `automaticSilentRenew`,
`signinRedirect`, `signinCallback`, `signoutRedirect`) et noter les URL dans le suivi.

## 2. Fichiers touchés

```
src/
├── shared/
│   ├── auth/ (NOUVEAU)
│   │   ├── oidc.ts          UserManager unique (réglages §3) — seul fichier qui importe oidc-client-ts
│   │   ├── session.ts       getAccessToken(), login(returnTo), completeLogin(), logout(), onSessionLost()
│   │   ├── me.ts            useMe() (E10, TanStack Query) · type Me, Role
│   │   └── navigation.ts    table rôle → entrées de menu (affichage seulement)
│   ├── api/     client.ts (+ en-tête Authorization ; 401 → session.onSessionLost) · types.ts (+ Role, Me, heldBy)
│   └── ui/      labels.ts (+ ROLE_LABELS)
├── features/auth/ (NOUVEAU)  pages/LoginPage.tsx · pages/CallbackPage.tsx
├── app/         routes.tsx (/login, /auth/callback publics ; loader requireSession sur le reste) ·
│                Layout.tsx (menu selon navigation.ts, nom, « Se déconnecter ») · csp.test.ts
├── test/        render.tsx (renderApp avec session et `Me` simulés) · fixtures.ts (me par rôle)
nginx.conf       connect-src 'self' http://localhost:8081
.env.example (NOUVEAU)  VITE_OIDC_AUTHORITY, VITE_OIDC_CLIENT_ID (valeurs publiques)
```

## 3. Réglages de la bibliothèque

- `authority` = `VITE_OIDC_AUTHORITY` (défaut `http://localhost:8081/realms/posepilot`),
  `client_id` = `VITE_OIDC_CLIENT_ID` (défaut `posepilot-front`), `redirect_uri` =
  `<origine>/auth/callback`, `post_logout_redirect_uri` = `<origine>/login`,
  `response_type: 'code'`, `scope: 'openid profile'`. Pas de `client_secret`.
- `userStore` : `WebStorageStateStore` sur `InMemoryWebStorage` → **jetons en mémoire
  seulement**. Conséquence assumée : recharger la page repasse par Keycloak, qui redonne la
  main sans ressaisie tant que sa session vit (un aller-retour, pas de formulaire).
- `stateStore` : `sessionStorage` (état du flux : `state`, `code_verifier` ; il doit survivre
  à la redirection ; il ne contient aucun jeton et est effacé au retour). C'est la **seule**
  mention de `sessionStorage` du dépôt, dans `oidc.ts`, avec une exception ESLint d'une ligne
  et son commentaire ; la règle `no-restricted-properties` reste active partout ailleurs.
- `automaticSilentRenew: true` (jeton de rafraîchissement), `loadUserInfo: false`,
  `monitorSession: false` (pas d'iframe).

## 4. Parcours

- **Garde de route** : loader `requireSession` de la route racine : pas de session →
  `throw redirect('/login?returnTo=…')`. `returnTo` passe par une liste blanche (chemin
  interne commençant par `/`, sans `//`), comme les paramètres d'URL de la 001.
- **Connexion** : `login(returnTo)` → `signinRedirect({ url_state | state: returnTo })`.
- **Retour** : `CallbackPage` (loader) → `signinCallback()` → `redirect(returnTo)` ; erreur →
  `/login?error=1`.
- **Appel API** : `client.ts` lit `await getAccessToken()` avant chaque `fetch`.
- **`401`** : `client.ts` appelle `onSessionLost()` une fois (verrou anti-rafale), qui vide la
  session et le `QueryClient`, puis navigue vers `/login?expired=1`. Pas de réessai.
- **Déconnexion** : `queryClient.clear()` puis `signoutRedirect()`.
- **Menu** : `navigation.ts` : `Record<Role, NavItem[]>`, union dédoublonnée pour plusieurs
  rôles. C'est de l'affichage : la table dit quoi montrer, l'API dit quoi permettre.

## 5. CSP et configuration

- `connect-src 'self' http://localhost:8081` : l'origine de Keycloak est écrite dans
  `nginx.conf` et `VITE_OIDC_AUTHORITY` est figée à la construction de l'image. Limite
  assumée (démonstration locale) ; montée en gamme : gabarit nginx + `envsubst` et un
  `/config.json` servi à l'exécution.
- La redirection vers Keycloak est une navigation (pas un formulaire, pas une iframe) :
  `form-action` et `frame-ancestors` ne bougent pas.
- En développement (`npm run dev`, port 5173) : pas de CSP ; le client Keycloak autorise les
  deux origines (plan API 004 §3).

## 6. Tests

| AC | Où |
|---|---|
| AC-34, AC-36, AC-40 | `features/auth/pages/*.test.tsx`, `app/routes.test.tsx` — `oidc.ts` simulé par `vi.mock` |
| AC-35 | `shared/api/client.test.ts` (en-tête) ; `shared/auth/oidc.test.ts` (réglages : `userStore` en mémoire ; après un `storeUser` simulé, les deux stockages du navigateur ne contiennent pas le jeton) ; test de source : aucun `client_secret` dans `src/` |
| AC-37, AC-39, AC-42 | `InterventionDetailPage.test.tsx`, `InterventionListPage.test.tsx` |
| AC-38 | `app/Layout.test.tsx`, `shared/auth/navigation.test.ts` |
| AC-41 | `app/csp.test.ts` ; preuve d'exécution (navigateur, console sans violation) dans le suivi |

## 7. Tests existants

`src/test/render.tsx` : `renderApp` installe par défaut une session simulée (`getAccessToken`
→ `"test-token"`) et un `Me` de rôle `STORE`, et accepte `{ me }` ou `{ session: null }`.
`src/test/api.ts` : répondre à `GET /api/v1/me`. Les 85 tests passent sans autre modification
que ces deux fichiers ; le vérifier **avant** d'écrire le premier test de la spec.

## 8. Pièges connus

1. React Router en mode data : `redirect` se lance dans un **loader**, pas dans un composant.
2. `StrictMode` rend deux fois : `signinCallback()` ne doit s'exécuter qu'une fois (loader,
   pas `useEffect`), sinon le second appel échoue (« state introuvable »).
3. `keepalive` (libération d'un hold à la fermeture) : l'en-tête `Authorization` doit y être
   aussi ; `getAccessToken` doit donc rester utilisable de façon synchrone-ou-presque
   (garder le dernier jeton en variable de module).
4. Le garde `.env` du dépôt (leçon L2) : `.env.example` est permis, `.env` non.
5. Ne pas afficher `error_description` de Keycloak (texte non maîtrisé) : message fixe.

## 9. Décisions et limites assumées

- **Jetons en mémoire** plutôt qu'en `sessionStorage` : un script injecté ne trouve rien à lire
  dans le stockage ; coût : un aller-retour Keycloak au rechargement.
- **Le front ne protège pas les routes par rôle** : il masque les entrées de menu ; l'URL
  saisie à la main reçoit le refus de l'API. Une seule autorité.
- **Origine Keycloak figée à la construction** (§5).
- **Pas de page « Accès refusé » dédiée** : le bloc d'erreur existant affiche le `detail`.

### Écarts au plan

(à remplir pendant l'implémentation)
