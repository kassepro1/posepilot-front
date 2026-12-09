import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { json, mockApi, sequence } from '../../../test/api'
import { artisan, page, problem, summary } from '../../../test/fixtures'
import { renderAt } from '../../../test/render'

const LIST = 'GET /api/v1/interventions'
const ARTISANS = 'GET /api/v1/artisans'
const unscheduled = { ...summary, id: 4, reference: 'INT-2026-0004', status: 'TO_SCHEDULE', scheduledDate: null, artisan: null } as const

describe('Liste des interventions', () => {
  it('AC-01 — chaque ligne montre référence, client, métier, statut, date, artisan (ou tiret) et mène au détail', async () => {
    mockApi({ [LIST]: page([summary, unscheduled]), [ARTISANS]: [artisan] })
    const { user, router } = renderAt('/interventions')

    const rows = await screen.findAllByRole('row')
    const [first, second] = rows.slice(1).map((row) => within(row))
    expect(first?.getByText('INT-2026-0003')).toBeInTheDocument()
    expect(first?.getByText('Mme Durand')).toBeInTheDocument()
    expect(first?.getByText('Cuisine')).toBeInTheDocument()
    expect(first?.getByText('Planifiée')).toBeInTheDocument()
    expect(first?.getByText('15/12/2026')).toBeInTheDocument()
    expect(first?.getByText('Atelier Martin')).toBeInTheDocument()
    expect(second?.getByText('À planifier')).toBeInTheDocument()
    expect(second?.getAllByText('—')).toHaveLength(2)

    await user.click(screen.getByRole('link', { name: 'INT-2026-0003' }))
    expect(router.state.location.pathname).toBe('/interventions/3')
  })

  it('AC-02 — choisir un statut puis un artisan envoie status et artisanId, les met dans l’URL et revient à la page 0', async () => {
    const api = mockApi({ [LIST]: page([summary], { totalPages: 3, totalElements: 41 }), [ARTISANS]: [artisan] })
    const { user, router } = renderAt('/interventions?page=2')
    await screen.findByText('INT-2026-0003')

    await user.selectOptions(screen.getByLabelText('Statut'), 'Planifiée')
    await user.selectOptions(screen.getByLabelText('Artisan'), 'Atelier Martin')

    const last = api.to(LIST).at(-1)
    expect(last?.search.get('status')).toBe('SCHEDULED')
    expect(last?.search.get('artisanId')).toBe('1')
    expect(last?.search.get('page')).toBe('0')
    expect(router.state.location.search).toBe('?status=SCHEDULED&artisanId=1')
  })

  it('AC-02 — les filtres portés par l’URL sont appliqués à l’ouverture', async () => {
    const api = mockApi({ [LIST]: page([summary]), [ARTISANS]: [artisan] })
    renderAt('/interventions?status=SCHEDULED&artisanId=1')
    await screen.findByText('INT-2026-0003')

    expect(api.to(LIST)[0]?.search.toString()).toBe('page=0&status=SCHEDULED&artisanId=1')
    expect(screen.getByLabelText('Statut')).toHaveValue('SCHEDULED')
    expect(await screen.findByRole('option', { name: 'Atelier Martin', selected: true })).toBeInTheDocument()
  })

  it('AC-02 — un filtre d’URL hors liste blanche n’est jamais envoyé à l’API', async () => {
    const api = mockApi({ [LIST]: page([summary]), [ARTISANS]: [artisan] })
    renderAt('/interventions?status=%3Cimg%3E&artisanId=abc')
    await screen.findByText('INT-2026-0003')

    expect(api.to(LIST)[0]?.search.toString()).toBe('page=0')
  })

  it('AC-03 — « Suivant » demande page=1 ; « Précédent » est désactivé en première page et « Suivant » en dernière', async () => {
    const api = mockApi({
      [LIST]: sequence(page([summary], { totalPages: 2, totalElements: 21 }), page([unscheduled], { page: 1, totalPages: 2, totalElements: 21 })),
      [ARTISANS]: [],
    })
    const { user } = renderAt('/interventions')
    await screen.findByText('INT-2026-0003')
    expect(screen.getByRole('button', { name: 'Précédent' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Suivant' }))

    expect(api.to(LIST).at(-1)?.search.get('page')).toBe('1')
    await screen.findByText('INT-2026-0004')
    expect(screen.getByRole('button', { name: 'Suivant' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Précédent' })).toBeEnabled()
  })

  it('AC-04 — indicateur de chargement, puis message « Aucune intervention » sur une page vide', async () => {
    mockApi({ [LIST]: page([]), [ARTISANS]: [] })
    renderAt('/interventions')

    expect(screen.getByRole('status')).toHaveTextContent('Chargement des interventions…')
    expect(await screen.findByText(/^Aucune intervention/)).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('AC-04 — une erreur affiche le detail du ProblemDetail dans role="alert"', async () => {
    const error = problem(400, 'VALIDATION_ERROR', 'Le paramètre size doit être compris entre 1 et 100.', '/api/v1/interventions', [])
    mockApi({ [LIST]: json(error, 400), [ARTISANS]: [] })
    renderAt('/interventions')

    expect(await screen.findByRole('alert')).toHaveTextContent('Le paramètre size doit être compris entre 1 et 100.')
  })

  it('AC-14 — filtres libellés, statut en texte, ligne atteignable au clavier', async () => {
    mockApi({ [LIST]: page([summary]), [ARTISANS]: [artisan] })
    const { user } = renderAt('/interventions')
    await screen.findByText('INT-2026-0003')

    expect(screen.getByLabelText('Statut').tagName).toBe('SELECT')
    expect(screen.getByLabelText('Artisan').tagName).toBe('SELECT')
    expect(within(screen.getByRole('table')).getByText('Planifiée')).toHaveClass('badge')

    // lien d'évitement, Interventions, Artisans, Statut, Artisan, puis la première ligne
    for (let i = 0; i < 6; i++) await user.tab()
    expect(screen.getByRole('link', { name: 'INT-2026-0003' })).toHaveFocus()
  })

  it('Sécurité — un nom de client contenant du HTML s’affiche en texte, sans être interprété', async () => {
    const payload = '<img src=x onerror=alert(1)>'
    mockApi({ [LIST]: page([{ ...summary, customerName: payload }]), [ARTISANS]: [] })
    renderAt('/interventions')

    expect(await screen.findByText(payload)).toBeInTheDocument()
    expect(document.querySelector('img')).toBeNull()
  })
})
