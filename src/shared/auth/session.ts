import { userManager } from './oidc'

// Session OIDC en mémoire (plan 004 §4). Seul `src/shared/auth/` connaît la bibliothèque.
// Le jeton est gardé en variable de module : lisible de façon synchrone (libération d'un hold en keepalive).

let accessToken: string | null = null
interface SessionEnd {
  /** Vide les données en mémoire (cache TanStack Query). */
  clearData: () => void
  /** Conduit sur /login avec « session expirée ». */
  toLogin: () => void
}
let end: SessionEnd = { clearData: () => undefined, toLogin: () => undefined }

userManager.events.addUserLoaded((user) => { accessToken = user.access_token }) // connexion, renouvellement
userManager.events.addUserUnloaded(() => { accessToken = null })
userManager.events.addSilentRenewError(() => { sessionLost() })

export const getAccessToken = () => accessToken
export const hasSession = () => accessToken !== null

/** Ce que fait l'application quand la session se ferme (branché par app/routes.tsx). */
export function onSessionEnd(handlers: SessionEnd) {
  end = handlers
}

/**
 * `401` ou renouvellement en échec : ferme la session locale une seule fois.
 * Sans session ouverte (déjà fermée, ou sur /login), ne fait rien : pas de boucle de redirection.
 */
export function sessionLost() {
  if (accessToken === null) return
  accessToken = null
  void userManager.removeUser()
  end.clearData()
  end.toLogin()
}

const DEFAULT_PAGE = '/interventions'

/** Liste blanche d'un `returnTo` : chemin interne seulement (pas de redirection ouverte), hors pages de connexion. */
export function safeReturnTo(value: unknown): string {
  if (typeof value !== 'string' || value.length > 500) return DEFAULT_PAGE
  // Caractères de contrôle : l'analyseur d'URL retire \t et \n, « /\t/evil » deviendrait « //evil ».
  // eslint-disable-next-line no-control-regex -- c'est précisément ce qu'on refuse
  if (/[\u0000-\u001F\u007F]/.test(value)) return DEFAULT_PAGE
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return DEFAULT_PAGE
  let url: URL
  try {
    url = new URL(value, window.location.origin)
  } catch {
    return DEFAULT_PAGE
  }
  if (url.origin !== window.location.origin) return DEFAULT_PAGE
  if (/^\/(login|auth)(\/|$)/.test(url.pathname)) return DEFAULT_PAGE
  return url.pathname + url.search + url.hash
}

/** Redirige vers Keycloak (code + PKCE) ; la page voulue voyage dans l'état du flux. */
export const login = (returnTo: unknown) => userManager.signinRedirect({ state: safeReturnTo(returnTo) })

/** Retour de Keycloak : échange le code, ouvre la session, rend la page voulue. Lève si le retour est invalide. */
export async function completeLogin(url: string): Promise<string> {
  const user = await userManager.signinCallback(url)
  if (!user) throw new Error('Retour de connexion inattendu')
  accessToken = user.access_token
  return safeReturnTo(user.state)
}

/**
 * Ferme la session ici (jeton et cache vidés), puis chez Keycloak, qui ramène sur /login.
 * `replace` : l'écran quitté ne reste pas dans l'historique.
 */
export async function logout() {
  accessToken = null
  end.clearData()
  await userManager.signoutRedirect({ redirectMethod: 'replace' })
}
