import { InMemoryWebStorage, UserManager, WebStorageStateStore, type UserManagerSettings } from 'oidc-client-ts'

// Seul fichier du dépôt qui configure la bibliothèque OIDC (oidc-client-ts 3.5, plan 004 §3).
// Client public : flux Authorization Code + PKCE (S256, par défaut), aucun secret de client.
// Réglages publics, figés à la construction (VITE_*, recopiés dans le bundle).
const origin = window.location.origin

export const oidcSettings: UserManagerSettings = {
  authority: import.meta.env.VITE_OIDC_AUTHORITY ?? 'http://localhost:8081/realms/posepilot',
  client_id: import.meta.env.VITE_OIDC_CLIENT_ID ?? 'posepilot-front',
  redirect_uri: `${origin}/auth/callback`,
  // URI enregistrée dans le client Keycloak (realm de l'API) : la racine ; sans session, elle mène à /login.
  post_logout_redirect_uri: `${origin}/`,
  response_type: 'code',
  scope: 'openid profile',
  // Jetons (accès, identité, rafraîchissement) en mémoire seulement : un rechargement repasse par Keycloak.
  userStore: new WebStorageStateStore({ store: new InMemoryWebStorage() }),
  // État transitoire du flux (state, code_verifier ; aucun jeton) : il doit survivre à la redirection.
  // Seule exception aux stockages du navigateur (AGENTS.md §4 quinquies). Défaut de la bibliothèque : localStorage.
  // eslint-disable-next-line no-restricted-properties -- exception unique et documentée, voir ci-dessus
  stateStore: new WebStorageStateStore({ store: window.sessionStorage }),
  // Renouvellement par jeton de rafraîchissement (pas d'iframe : aucun frame-src dans la CSP).
  automaticSilentRenew: true,
  loadUserInfo: false,
  monitorSession: false,
}

export const userManager = new UserManager(oidcSettings)
