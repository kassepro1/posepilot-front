// Faux `src/shared/auth/oidc.ts`, installé pour tous les tests par setup.ts : aucun test ne parle à Keycloak.
// Il imite seulement ce que session.ts utilise du UserManager d'oidc-client-ts 3.5.
import { vi } from 'vitest'

interface FakeUser {
  access_token: string
  state?: unknown
}

const handlers = {
  userLoaded: [] as ((user: FakeUser) => void)[],
  userUnloaded: [] as (() => void)[],
  silentRenewError: [] as ((error: Error) => void)[],
}

export const oidcSettings = {}

export const userManager = {
  events: {
    addUserLoaded: (cb: (user: FakeUser) => void) => handlers.userLoaded.push(cb),
    addUserUnloaded: (cb: () => void) => handlers.userUnloaded.push(cb),
    addSilentRenewError: (cb: (error: Error) => void) => handlers.silentRenewError.push(cb),
  },
  signinRedirect: vi.fn<(args?: { state?: unknown }) => Promise<void>>(() => Promise.resolve()),
  signinCallback: vi.fn<(url?: string) => Promise<FakeUser | undefined>>(() => Promise.reject(new Error('signinCallback non simulé'))),
  signoutRedirect: vi.fn<(args?: { redirectMethod?: string }) => Promise<void>>(() => Promise.resolve()),
  removeUser: vi.fn(() => Promise.resolve()),
}

/** Pilote du faux : ce que la bibliothèque ferait (connexion ou renouvellement, retrait, échec du renouvellement). */
export const fakeOidc = {
  loadUser: (accessToken: string) => { for (const cb of handlers.userLoaded) cb({ access_token: accessToken }) },
  unloadUser: () => { for (const cb of handlers.userUnloaded) cb() },
  failSilentRenew: () => { for (const cb of handlers.silentRenewError) cb(new Error('invalid_grant')) },
}
