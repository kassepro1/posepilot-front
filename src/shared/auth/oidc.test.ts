import { User } from 'oidc-client-ts'
import { describe, expect, it, vi } from 'vitest'

vi.unmock('./oidc') // ce fichier lit la vraie configuration (setup.ts installe un faux partout ailleurs)
const { oidcSettings, userManager } = await import('./oidc')

const sources = import.meta.glob(['/src/**/*.{ts,tsx}', '!/src/**/*.test.{ts,tsx}'], { query: '?raw', import: 'default', eager: true })

/* eslint-disable no-restricted-properties -- le test inspecte justement les stockages du navigateur */
const browserStorage = () => [window.localStorage, window.sessionStorage].flatMap((storage) => Object.keys(storage).map((key) => `${key}=${storage.getItem(key) ?? ''}`)).join('\n')
/* eslint-enable no-restricted-properties */

describe('Configuration OIDC', () => {
  it('AC-35 — client public : flux code (PKCE par défaut), pas de secret, renouvellement sans iframe', () => {
    expect(oidcSettings).toMatchObject({
      authority: 'http://localhost:8081/realms/posepilot',
      client_id: 'posepilot-front',
      redirect_uri: `${window.location.origin}/auth/callback`,
      post_logout_redirect_uri: `${window.location.origin}/`, // URI enregistrée du client Keycloak (E2E 5)
      response_type: 'code',
      automaticSilentRenew: true,
      monitorSession: false,
    })
    expect(oidcSettings).not.toHaveProperty('client_secret')
    expect(oidcSettings).not.toHaveProperty('disablePKCE')
    expect(userManager.settings.disablePKCE).toBe(false)
  })

  it('AC-35 — les jetons restent en mémoire : ni localStorage ni sessionStorage ne les contiennent', async () => {
    const user = new User({
      access_token: 'access-AC35',
      id_token: 'id-AC35',
      refresh_token: 'refresh-AC35',
      token_type: 'Bearer',
      profile: { sub: 's', iss: 'i', aud: 'a', exp: 0, iat: 0 },
    })
    await userManager.storeUser(user)

    expect((await userManager.getUser())?.access_token).toBe('access-AC35')
    expect(browserStorage()).not.toMatch(/AC35/)
  })

  it('AC-35 — seul l’état transitoire du flux passe par sessionStorage', async () => {
    await userManager.settings.stateStore.set('state-1', '{"code_verifier":"v"}')
    // eslint-disable-next-line no-restricted-properties -- vérification de l'exception documentée
    expect(window.sessionStorage.getItem('oidc.state-1')).toBe('{"code_verifier":"v"}')
  })

  it('AC-35 — aucun secret de client dans src/', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(30)
    for (const [file, source] of Object.entries(sources)) expect(source, file).not.toMatch(/client_secret|clientSecret/i)
  })
})
