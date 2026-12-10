import { act, cleanup, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { json, mockApi, sequence } from '../test/api'
import { dashboard, me, page, problem, summary } from '../test/fixtures'
import { renderAt } from '../test/render'

const navLinks = () => within(screen.getByRole('navigation', { name: 'Navigation principale' })).queryAllByRole('link').map((l) => l.textContent)

describe('Barre supérieure selon Me.roles', () => {
  it('AC-38, AC-48, AC-80 — STORE : « Tableau de bord », « Interventions », « Planning » (spec 010), « Devis » (spec 007), « Clients », « Artisans », le nom et « Se déconnecter »', async () => {
    mockApi({ 'GET /api/v1/interventions': page([summary]) })
    renderAt('/interventions', { me: me.STORE })

    expect(await screen.findByText('Camille Dupont')).toBeInTheDocument()
    expect(navLinks()).toEqual(['Tableau de bord', 'Interventions', 'Planning', 'Devis', 'Clients', 'Artisans'])
    expect(screen.getByRole('link', { name: 'Se déconnecter' })).toBeInTheDocument()
  })

  it('AC-38, AC-69, AC-80 — ARTISAN : « Mes rendez-vous », « Mon planning » (spec 010), « Mes disponibilités » (spec 008) et « Mon profil » seulement (spec 006)', async () => {
    mockApi({ 'GET /api/v1/interventions': page([summary]) })
    renderAt('/interventions', { me: me.ARTISAN })

    expect(await screen.findByText('Atelier Martin', { selector: '[data-testid="user-name"]' })).toBeInTheDocument()
    expect(navLinks()).toEqual(['Mes rendez-vous', 'Mon planning', 'Mes disponibilités', 'Mon profil'])
  })

  it('AC-38 — sans rôle : aucune entrée de données, un message', async () => {
    mockApi({})
    renderAt('/', { me: me.NONE })

    expect(await screen.findByText('Aucun écran n’est encore disponible pour votre compte.')).toBeInTheDocument()
    expect(navLinks()).toEqual([])
    expect(screen.getByRole('link', { name: 'Se déconnecter' })).toBeInTheDocument()
  })

  it('AC-46, AC-48 — CUSTOMER : « Mes interventions » et « Mes devis » (spec 007), et / mène à son espace', async () => {
    mockApi({ 'GET /api/v1/interventions': page([summary]) })
    const { router } = renderAt('/', { me: me.CUSTOMER })

    expect(await screen.findByText('INT-2026-0003')).toBeInTheDocument()
    expect(navLinks()).toEqual(['Mes interventions', 'Mes devis'])
    expect(router.state.location.pathname).toBe('/my/interventions')
  })

  it('AC-38, AC-80 — STORE et ADMIN arrivent sur le tableau de bord depuis / (spec 010)', async () => {
    for (const role of ['STORE', 'ADMIN'] as const) {
      const api = mockApi({ 'GET /api/v1/dashboard': dashboard })
      const { router } = renderAt('/', { me: me[role] })
      expect(await screen.findByRole('heading', { level: 1, name: 'Tableau de bord' })).toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/dashboard')
      expect(api.to('GET /api/v1/dashboard')).toHaveLength(1)
      cleanup()
    }
  })

  it('AC-80 — ARTISAN arrive sur « Mes rendez-vous » depuis / ; E39 n’est pas appelé', async () => {
    const api = mockApi({ 'GET /api/v1/interventions': page([summary]) })
    const { router } = renderAt('/', { me: me.ARTISAN })
    expect(await screen.findByText('INT-2026-0003')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/my/appointments')
    expect(api.to('GET /api/v1/dashboard')).toHaveLength(0)
  })

  it('AC-38 — une URL hors de la navigation se charge et affiche le refus de l’API (le front ne protège pas)', async () => {
    const server = mockApi({ 'GET /api/v1/artisans': json(problem(403, 'FORBIDDEN', 'Accès refusé.', '/api/v1/artisans'), 403) })
    renderAt('/artisans', { me: me.ARTISAN })

    expect(await screen.findByText('Accès refusé.')).toBeInTheDocument()
    expect(server.to('GET /api/v1/artisans')).toHaveLength(1)
    expect(navLinks()).toEqual(['Mes rendez-vous', 'Mon planning', 'Mes disponibilités', 'Mon profil'])
  })
})

// Spec 009 : le lien « Notifications » de la barre et son nombre de non lues (E37), redemandé toutes les 30 s.
const UNREAD = 'GET /api/v1/notifications/unread-count'
/** La barre de l'application (premier `header` ; jsdom donne aussi le rôle « banner » à l'en-tête de page dans `main`). */
const bar = () => screen.getAllByRole('banner')[0] as HTMLElement
const banner = () => within(bar())

describe('Barre supérieure — notifications (spec 009)', () => {
  it('AC-71 — le lien « Notifications » porte le nombre de E37 : nom accessible « Notifications, 3 non lues », 3 visible', async () => {
    mockApi({ 'GET /api/v1/interventions': page([summary]), [UNREAD]: { count: 3 } })
    renderAt('/interventions')

    const link = await banner().findByRole('link', { name: 'Notifications, 3 non lues' })
    expect(link).toHaveAttribute('href', '/notifications')
    expect(link).toHaveTextContent(/^Notifications3$/)
  })

  it('AC-71 — une seule non lue : « Notifications, 1 non lue » ; aucune : « Notifications », sans nombre', async () => {
    mockApi({ 'GET /api/v1/interventions': page([summary]), [UNREAD]: { count: 1 } })
    renderAt('/interventions')
    expect(await banner().findByRole('link', { name: 'Notifications, 1 non lue' })).toBeInTheDocument()
  })

  it('AC-71 — zéro non lue : « Notifications », aucun nombre affiché', async () => {
    const server = mockApi({ 'GET /api/v1/interventions': page([summary]), [UNREAD]: { count: 0 } })
    renderAt('/interventions')
    await waitFor(() => { expect(server.to(UNREAD)).toHaveLength(1) })
    const link = await banner().findByRole('link', { name: 'Notifications' })
    expect(link).toHaveTextContent(/^Notifications$/)
  })

  it('AC-71 — pour chaque rôle (ADMIN, STORE, ARTISAN, CUSTOMER) ; sans rôle, ni lien ni appel à E37 (E37 ne lui est pas ouvert)', async () => {
    for (const role of ['ADMIN', 'STORE', 'ARTISAN', 'CUSTOMER'] as const) {
      const server = mockApi({ 'GET /api/v1/interventions': page([summary]), 'GET /api/v1/dashboard': dashboard, [UNREAD]: { count: 2 } }) // accueil du magasin : tableau de bord (spec 010)
      const { unmount } = renderAtWithUnmount('/', role)
      expect(await banner().findByRole('link', { name: 'Notifications, 2 non lues' })).toBeInTheDocument()
      expect(server.to(UNREAD)).toHaveLength(1)
      unmount()
    }
    const server = mockApi({})
    renderAt('/', { me: me.NONE })
    expect(await screen.findByText('Aucun écran n’est encore disponible pour votre compte.')).toBeInTheDocument()
    expect(banner().queryByRole('link', { name: /Notifications/ })).not.toBeInTheDocument()
    expect(server.to(UNREAD)).toHaveLength(0)
  })

  it('AC-71 — une erreur de E37 n’affiche rien et ne casse pas la barre : le lien reste, sans nombre ni alerte', async () => {
    const server = mockApi({ 'GET /api/v1/interventions': page([summary]), [UNREAD]: json(problem(500, 'INTERNAL_ERROR', 'Une erreur interne est survenue.', '/api/v1/notifications/unread-count'), 500) })
    renderAt('/interventions')
    expect(await screen.findByText('INT-2026-0003')).toBeInTheDocument()
    await waitFor(() => { expect(server.to(UNREAD)).toHaveLength(1) })
    expect(banner().getByRole('link', { name: 'Notifications' })).toBeInTheDocument()
    expect(navLinks()).toEqual(['Tableau de bord', 'Interventions', 'Planning', 'Devis', 'Clients', 'Artisans']) // spec 010
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByText('Une erreur interne est survenue.')).not.toBeInTheDocument()
  })

  it('AC-71, AC-36 — un 401 de E37 suit la règle commune : session fermée, /login « session expirée »', async () => {
    mockApi({ 'GET /api/v1/interventions': page([summary]), [UNREAD]: json(problem(401, 'UNAUTHENTICATED', 'Authentification requise.', '/api/v1/notifications/unread-count'), 401) })
    const { router } = renderAt('/interventions')
    await waitFor(() => { expect(router.state.location.pathname).toBe('/login') })
    expect(router.state.location.search).toBe('?expired=1')
  })

  it('AC-71 — aucune région « live » dans la barre : le nombre n’est pas réannoncé à chaque interrogation', async () => {
    mockApi({ 'GET /api/v1/interventions': page([summary]), [UNREAD]: { count: 3 } })
    renderAt('/interventions')
    await banner().findByRole('link', { name: 'Notifications, 3 non lues' })
    expect(bar().querySelectorAll('[aria-live], [role="status"], [role="alert"], [role="log"]')).toHaveLength(0)
  })
})

describe('Barre supérieure — interrogation périodique de E37 (horloge simulée)', () => {
  // Seuls setInterval et clearInterval sont simulés : c'est par eux que TanStack Query répète la requête
  // (`refetchInterval`). setTimeout reste réel : rendus, notifications de TanStack Query et `findBy`.
  beforeEach(() => { vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] }) })
  afterEach(() => {
    vi.useRealTimers()
    setVisibility('visible')
  })

  /** Avance l'horloge simulée, puis laisse partir une éventuelle requête (tâches réelles). */
  const advance = async (ms: number) => {
    act(() => { vi.advanceTimersByTime(ms) })
    await act(() => new Promise((resolve) => { setTimeout(resolve, 20) }))
  }

  it('AC-71 — E37 est redemandé toutes les 30 s tant que l’onglet est visible, et le nombre affiché suit', async () => {
    const server = mockApi({ 'GET /api/v1/interventions': page([summary]), [UNREAD]: sequence({ count: 1 }, { count: 2 }, { count: 5 }) })
    renderAt('/interventions')
    expect(await banner().findByRole('link', { name: 'Notifications, 1 non lue' })).toBeInTheDocument()
    expect(server.to(UNREAD)).toHaveLength(1)

    await advance(29_999)
    expect(server.to(UNREAD)).toHaveLength(1)
    await advance(1)
    expect(server.to(UNREAD)).toHaveLength(2)
    expect(await banner().findByRole('link', { name: 'Notifications, 2 non lues' })).toBeInTheDocument()

    await advance(30_000)
    expect(server.to(UNREAD)).toHaveLength(3)
    expect(await banner().findByRole('link', { name: 'Notifications, 5 non lues' })).toBeInTheDocument()
  })

  it('AC-71 — onglet masqué : plus aucune interrogation ; de nouveau visible : elle reprend au rythme de 30 s', async () => {
    const server = mockApi({ 'GET /api/v1/interventions': page([summary]), [UNREAD]: { count: 1 } })
    renderAt('/interventions')
    await banner().findByRole('link', { name: 'Notifications, 1 non lue' })
    expect(server.to(UNREAD)).toHaveLength(1)

    setVisibility('hidden')
    await advance(5 * 60_000)
    expect(server.to(UNREAD)).toHaveLength(1)

    setVisibility('visible')
    await advance(30_000)
    expect(server.to(UNREAD)).toHaveLength(2)
  })

  for (const [status, code] of [[429, 'RATE_LIMITED'], [403, 'FORBIDDEN'], [404, 'NOT_FOUND']] as const) {
    it(`AC-71, AC-81 — un ${String(status)} de E37 n’est ni retenté ni relancé par l’interrogation ; rien n’est affiché`, async () => {
      const server = mockApi({ 'GET /api/v1/interventions': page([summary]), [UNREAD]: json(problem(status, code, 'Refusé.', '/api/v1/notifications/unread-count'), status) })
      renderAt('/interventions')
      await waitFor(() => { expect(server.to(UNREAD)).toHaveLength(1) })
      await advance(0)

      await advance(5 * 60_000)
      expect(server.to(UNREAD)).toHaveLength(1)
      expect(banner().getByRole('link', { name: 'Notifications' })).toBeInTheDocument()
      expect(screen.queryByText('Refusé.')).not.toBeInTheDocument()
    })
  }

  it('AC-71 — une panne serveur (500) n’est pas un refus : rien n’est affiché, l’interrogation continue à 30 s', async () => {
    const server = mockApi({ 'GET /api/v1/interventions': page([summary]), [UNREAD]: sequence(json(problem(500, 'INTERNAL_ERROR', 'Erreur.', '/api/v1/notifications/unread-count'), 500), { count: 4 }) })
    renderAt('/interventions')
    await waitFor(() => { expect(server.to(UNREAD)).toHaveLength(1) })
    await advance(0)
    expect(banner().getByRole('link', { name: 'Notifications' })).toBeInTheDocument()

    await advance(30_000)
    expect(server.to(UNREAD)).toHaveLength(2)
    expect(await banner().findByRole('link', { name: 'Notifications, 4 non lues' })).toBeInTheDocument()
  })
})

/** État de l'onglet vu par le navigateur (jsdom : toujours « visible ») ; `visibilitychange` prévient TanStack Query. */
function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state })
  window.dispatchEvent(new Event('visibilitychange'))
}

function renderAtWithUnmount(path: string, role: 'ADMIN' | 'STORE' | 'ARTISAN' | 'CUSTOMER') {
  renderAt(path, { me: me[role] })
  return { unmount: cleanup }
}
