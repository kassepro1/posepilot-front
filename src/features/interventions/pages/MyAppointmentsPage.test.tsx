import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockApi } from '../../../test/api'
import { detail, me, page, summary } from '../../../test/fixtures'
import { renderAt } from '../../../test/render'

const LIST = 'GET /api/v1/interventions'

describe('Espace intervenant : mes rendez-vous', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-09T08:00:00') }) })
  afterEach(() => { vi.useRealTimers() })

  it('AC-55 — E1 avec sort=SCHEDULED_ASC et dateFrom = aujourd’hui ; date et créneau, référence, client, adresse, statut ; ni filtre ni création', async () => {
    const api = mockApi({ [LIST]: page([summary]) })
    renderAt('/my/appointments', { me: me.ARTISAN })

    const table = await screen.findByRole('table')
    expect(screen.getByRole('heading', { level: 1, name: 'Mes rendez-vous' })).toBeInTheDocument()
    expect(within(table).getAllByRole('columnheader').map((c) => c.textContent)).toEqual(['Rendez-vous', 'Référence', 'Client', 'Adresse', 'Statut'])
    expect(within(table).getAllByRole('cell').map((c) => c.textContent)).toEqual(['15/12/2026 matin', 'INT-2026-0003', 'Mme Durand', '12 rue des Lilas, 69003 Lyon', 'Planifiée'])
    expect(api.to(LIST)[0]?.search.toString()).toBe('page=0&dateFrom=2026-12-09&sort=SCHEDULED_ASC')
    expect(screen.queryByRole('search')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Nouvelle intervention' })).not.toBeInTheDocument()
    expect(api.to('GET /api/v1/artisans')).toHaveLength(0)
  })

  it('AC-55 — chargement puis aucun rendez-vous', async () => {
    mockApi({ [LIST]: page([]) })
    renderAt('/my/appointments', { me: me.ARTISAN })
    expect(screen.getByRole('status')).toHaveTextContent('Chargement des interventions…')
    expect(await screen.findByText('Aucun rendez-vous à venir.')).toBeInTheDocument()
  })

  it('AC-55 — le détail ne propose que les transitions de l’API (« Démarrer »), retour vers « Mes rendez-vous »', async () => {
    mockApi({ [LIST]: page([summary]), 'GET /api/v1/interventions/3': { ...detail, allowedTransitions: ['IN_PROGRESS'] } })
    const { user, router } = renderAt('/my/appointments', { me: me.ARTISAN })

    await user.click(await screen.findByRole('link', { name: 'INT-2026-0003' }))
    const group = await screen.findByRole('group', { name: 'Actions sur l’intervention' })
    expect(within(group).getAllByRole('button').map((b) => b.textContent)).toEqual(['Démarrer'])

    await user.click(screen.getByRole('link', { name: '← Mes rendez-vous' }))
    await waitFor(() => { expect(router.state.location.pathname).toBe('/my/appointments') })
  })

  it('AC-55, AC-38, AC-80 — un ARTISAN arrive sur « Mes rendez-vous » ; menu « Mes rendez-vous », « Mon planning » (spec 010), « Mes disponibilités » (spec 008), « Mon profil »', async () => {
    mockApi({ [LIST]: page([summary]) })
    const { router } = renderAt('/', { me: me.ARTISAN })

    await screen.findByRole('table')
    expect(router.state.location.pathname).toBe('/my/appointments')
    const nav = screen.getByRole('navigation', { name: 'Navigation principale' })
    expect(within(nav).getAllByRole('link').map((l) => l.textContent)).toEqual(['Mes rendez-vous', 'Mon planning', 'Mes disponibilités', 'Mon profil'])
  })

  it('AC-38 — un ARTISAN qui ouvre la liste générale (URL saisie) : E6 n’est pas appelé (pas de 403), pas de filtre « Artisan »', async () => {
    const api = mockApi({ [LIST]: page([summary]) })
    renderAt('/interventions', { me: me.ARTISAN })

    await screen.findByRole('table')
    expect(screen.getByRole('search')).toBeInTheDocument()
    expect(screen.queryByLabelText('Artisan')).not.toBeInTheDocument()
    expect(api.to('GET /api/v1/artisans')).toHaveLength(0)
  })
})
