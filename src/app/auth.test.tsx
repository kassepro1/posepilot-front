import { screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { getAccessToken, safeReturnTo } from '../shared/auth/session'
import { json, mockApi } from '../test/api'
import { detail, page, problem, summary } from '../test/fixtures'
import { userManager } from '../test/oidc'
import { renderAt } from '../test/render'
import main from '../main.tsx?raw'

const unauthorized = (instance: string) => json(problem(401, 'UNAUTHENTICATED', 'Authentification requise.', instance), 401)

describe('Connexion', () => {
  it('AC-34 — sans session, toute page mène à /login : « PosePilot », « Se connecter », rien d’autre, aucun appel à l’API', async () => {
    const server = mockApi({})
    const { router } = renderAt('/interventions/3?tab=x', { session: null })

    expect(await screen.findByRole('button', { name: 'Se connecter' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
    expect(screen.getByText('PosePilot')).toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Se déconnecter' })).not.toBeInTheDocument()
    expect(server.calls).toHaveLength(0)
  })

  it('AC-34 — « Se connecter » demande la redirection à la bibliothèque avec la page voulue en mémoire', async () => {
    mockApi({})
    const { user } = renderAt('/interventions/3', { session: null })

    await user.click(await screen.findByRole('button', { name: 'Se connecter' }))

    expect(userManager.signinRedirect).toHaveBeenCalledWith({ state: '/interventions/3' })
  })

  it('AC-34 — le retour de Keycloak ouvre la session et mène à la page voulue, jeton joint', async () => {
    vi.mocked(userManager.signinCallback).mockResolvedValueOnce({ access_token: 'fresh-token', state: '/interventions/3' })
    const server = mockApi({ 'GET /api/v1/interventions/3': detail })
    const { router } = renderAt('/auth/callback?code=abc&state=xyz', { session: null })

    expect(await screen.findByRole('heading', { name: 'INT-2026-0003' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/interventions/3')
    expect(userManager.signinCallback).toHaveBeenCalledWith('http://localhost/auth/callback?code=abc&state=xyz')
    expect(server.to('GET /api/v1/interventions/3')[0]?.authorization).toBe('Bearer fresh-token')
  })

  it('AC-34 — retour de Keycloak et déconnexion (routes à loader) : un état d’attente, aucun avertissement du routeur', async () => {
    // Trouvé par la suite E2E (E2E 6) : « No HydrateFallback element provided » en console.
    const warn = vi.spyOn(console, 'warn')
    vi.mocked(userManager.signinCallback).mockReturnValueOnce(new Promise(() => undefined))
    mockApi({})
    renderAt('/auth/callback?code=abc&state=xyz', { session: null })

    expect(await screen.findByRole('status')).toHaveTextContent('Connexion en cours…')
    expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('HydrateFallback'))
  })

  it('AC-34 — un retour en erreur (access_denied, state inconnu) affiche « La connexion a échoué. » sans détail technique', async () => {
    vi.mocked(userManager.signinCallback).mockRejectedValueOnce(new Error('No matching state found in storage'))
    mockApi({})
    const { router } = renderAt('/auth/callback?error=access_denied&error_description=User+denied', { session: null })

    expect(await screen.findByText('La connexion a échoué.')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
    expect(screen.queryByText(/matching|denied/i)).not.toBeInTheDocument()
    expect(getAccessToken()).toBeNull()
  })

  it('AC-34 — returnTo passe par une liste blanche : chemin interne seulement', () => {
    expect(safeReturnTo('/interventions/3?status=DONE')).toBe('/interventions/3?status=DONE')
    for (const hostile of ['https://evil.example', '//evil.example/x', '/\\evil.example', 'javascript:alert(1)', '/login', '/auth/callback?x', 42, null, `/${'a'.repeat(600)}`]) {
      expect(safeReturnTo(hostile)).toBe('/interventions')
    }
  })

  it('AC-34 — returnTo : un caractère de contrôle (retiré par l’analyseur d’URL du navigateur) ne mène pas hors du site', () => {
    // « /\t/evil.example » devient « //evil.example » une fois tabulation et saut de ligne retirés.
    const hostile = ['/\t/evil.example', '/\n/evil.example', '/\r/evil.example', '/\u0000/x', '/\u007f/x', decodeURIComponent('/%09/evil.example'), decodeURIComponent('/%0A/evil.example')]
    for (const value of hostile) {
      expect(safeReturnTo(value)).toBe('/interventions')
    }
    // Résolu sur l'origine : /login et /auth refusés sur le chemin résolu ; chemin, recherche et ancre gardés.
    expect(safeReturnTo('/x/../login')).toBe('/interventions')
    expect(safeReturnTo('/x/../auth/callback')).toBe('/interventions')
    expect(safeReturnTo('/interventions/3?q=a#h')).toBe('/interventions/3?q=a#h')
  })

  it('AC-34 — le retour de Keycloak remplace /auth/callback?code=… dans l’historique (le code ne s’y garde pas)', async () => {
    vi.mocked(userManager.signinCallback).mockResolvedValueOnce({ access_token: 'fresh-token', state: '/interventions/3' })
    mockApi({ 'GET /api/v1/interventions/3': detail })
    const { router } = renderAt('/auth/callback?code=abc&state=xyz', { session: null })

    await screen.findByRole('heading', { name: 'INT-2026-0003' })
    expect(router.state.historyAction).toBe('REPLACE')
    // Retour arrière : plus de /auth/callback à rejouer, l'historique n'a qu'une entrée.
    await router.navigate(-1)
    expect(router.state.location.pathname).toBe('/interventions/3')
  })

  it('AC-34 — un retour en erreur remplace aussi /auth/callback dans l’historique', async () => {
    vi.mocked(userManager.signinCallback).mockRejectedValueOnce(new Error('x'))
    mockApi({})
    const { router } = renderAt('/auth/callback?error=access_denied', { session: null })

    await screen.findByText('La connexion a échoué.')
    expect(router.state.historyAction).toBe('REPLACE')
  })
})

describe('Session expirée', () => {
  it('AC-36 — l’application réelle branche la fin de session sur son routeur et son cache (pas seulement le helper de test)', () => {
    // Trouvé par la suite E2E (E2E 4) : renderAt branchait connectSession, main.tsx non.
    expect(main).toMatch(/connectSession\(router, queryClient\)/)
  })

  it('AC-36 — un 401 ferme la session, mène à /login avec le message, vide le cache, ne rejoue pas', async () => {
    const server = mockApi({ 'GET /api/v1/interventions': unauthorized('/api/v1/interventions') })
    const { router, queryClient } = renderAt('/interventions')

    expect(await screen.findByText('Votre session a expiré. Reconnectez-vous.')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
    expect(getAccessToken()).toBeNull()
    expect(queryClient.getQueryCache().getAll()).toHaveLength(0)
    expect(server.to('GET /api/v1/interventions')).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Se connecter' })).toBeInTheDocument()
  })
})

describe('Déconnexion', () => {
  it('AC-40 — « Se déconnecter » vide le jeton et le cache, puis demande la fin de session à Keycloak', async () => {
    mockApi({ 'GET /api/v1/interventions': page([summary]) })
    const { user, queryClient } = renderAt('/interventions')
    await screen.findByText('INT-2026-0003')

    await user.click(screen.getByRole('link', { name: 'Se déconnecter' }))

    await waitFor(() => { expect(userManager.signoutRedirect).toHaveBeenCalledWith({ redirectMethod: 'replace' }) })
    expect(getAccessToken()).toBeNull()
    expect(queryClient.getQueryCache().getAll()).toHaveLength(0)
  })
})

describe('Limitation de débit', () => {
  it('AC-81 — un 429 RATE_LIMITED affiche son detail, garde la session et n’est pas relancé', async () => {
    const tooMany = problem(429, 'RATE_LIMITED', 'Trop de requêtes. Patientez un instant avant de réessayer.', '/api/v1/interventions')
    const server = mockApi({ 'GET /api/v1/interventions': json(tooMany, 429), 'GET /api/v1/artisans': [] })
    const { router } = renderAt('/interventions')

    expect(await screen.findByRole('alert')).toHaveTextContent('Trop de requêtes. Patientez un instant avant de réessayer.')
    await new Promise((resolve) => setTimeout(resolve, 300))
    expect(server.to('GET /api/v1/interventions')).toHaveLength(1)
    expect(router.state.location.pathname).toBe('/interventions')
    expect(getAccessToken()).toBe('test-token')
  })
})

