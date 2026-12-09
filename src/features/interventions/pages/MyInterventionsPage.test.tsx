import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { json, mockApi } from '../../../test/api'
import { me, page, problem, summary } from '../../../test/fixtures'
import { renderAt } from '../../../test/render'

const LIST = 'GET /api/v1/interventions'
const mine = { ...summary, allowedTransitions: [], version: 4, history: [] }

describe('Espace client : mes interventions', () => {
  it('AC-46 — E1 avec sort=SCHEDULED_ASC, sans customerId ; référence, métier, statut en badge, rendez-vous, artisan ; ni filtre ni création', async () => {
    const api = mockApi({ [LIST]: page([summary]) })
    renderAt('/my/interventions', { me: me.CUSTOMER })

    const table = await screen.findByRole('table')
    expect(within(table).getAllByRole('columnheader').map((c) => c.textContent)).toEqual(['Référence', 'Métier', 'Statut', 'Rendez-vous', 'Artisan'])
    expect(within(table).getByText('Planifiée')).toHaveClass('MuiChip-label')
    expect(within(table).getByText('15/12/2026 matin')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Mes interventions' })).toBeInTheDocument()
    expect(api.to(LIST)[0]?.search.toString()).toBe('page=0&sort=SCHEDULED_ASC')
    expect(screen.queryByRole('search')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Artisan')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Nouvelle intervention' })).not.toBeInTheDocument()
    expect(api.to('GET /api/v1/artisans')).toHaveLength(0)
  })

  it('AC-46 — chargement puis liste vide', async () => {
    mockApi({ [LIST]: page([]) })
    renderAt('/my/interventions', { me: me.CUSTOMER })
    expect(screen.getByRole('status')).toHaveTextContent('Chargement des interventions…')
    expect(await screen.findByText('Aucune intervention pour le moment.')).toBeInTheDocument()
  })

  it('AC-46 — le détail s’ouvre sans aucune action (allowedTransitions []), retour vers « Mes interventions »', async () => {
    mockApi({ [LIST]: page([summary]), 'GET /api/v1/interventions/3': mine })
    const { user, router } = renderAt('/my/interventions', { me: me.CUSTOMER })

    await user.click(await screen.findByRole('link', { name: 'INT-2026-0003' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'INT-2026-0003' })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Actions sur l’intervention' })).not.toBeInTheDocument()
    expect(screen.queryAllByRole('button')).toHaveLength(0)

    await user.click(screen.getByRole('link', { name: '← Mes interventions' }))
    await waitFor(() => { expect(router.state.location.pathname).toBe('/my/interventions') })
  })

  it('AC-46 — 404 sur un détail (intervention d’un autre) : l’écran « introuvable » habituel, aucune donnée', async () => {
    const notFound = problem(404, 'NOT_FOUND', 'Intervention introuvable.', '/api/v1/interventions/1')
    mockApi({ 'GET /api/v1/interventions/1': json(notFound, 404) })
    renderAt('/interventions/1', { me: me.CUSTOMER })

    expect(await screen.findByRole('alert')).toHaveTextContent('Intervention introuvable.')
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument()
  })
})
