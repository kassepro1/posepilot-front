import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { json, mockApi, sequence } from '../../../test/api'
import { artisan, page, problem, summary } from '../../../test/fixtures'
import { renderAt } from '../../../test/render'

const LIST = 'GET /api/v1/interventions'
const ARTISANS = 'GET /api/v1/artisans'
const unscheduled = { ...summary, id: 4, reference: 'INT-2026-0004', status: 'TO_SCHEDULE', scheduledDate: null, slot: null, artisan: null } as const
const listCalls = (api: ReturnType<typeof mockApi>) => api.to(LIST)
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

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
    expect(first?.getByText('15/12/2026 matin')).toBeInTheDocument()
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
    expect(within(screen.getByRole('table')).getByText('Planifiée')).toHaveClass('MuiChip-label')

    // lien d'évitement, Tableau de bord (spec 010), Interventions, Planning (spec 010), Devis (spec 007), Clients (spec 005),
    // Artisans, Notifications (spec 009), Se déconnecter (spec 004), Nouvelle intervention (spec 005), Rechercher, Statut,
    // Artisan, Du, Au, puis la première ligne
    await screen.findByRole('link', { name: 'Nouvelle intervention' })
    for (let i = 0; i < 16; i++) await user.tab()
    expect(screen.getByRole('link', { name: 'INT-2026-0003' })).toHaveFocus()
  })

  it('Sécurité — un nom de client contenant du HTML s’affiche en texte, sans être interprété', async () => {
    const payload = '<img src=x onerror=alert(1)>'
    mockApi({ [LIST]: page([{ ...summary, customerName: payload }]), [ARTISANS]: [] })
    renderAt('/interventions')

    expect(await screen.findByText(payload)).toBeInTheDocument()
    expect(document.querySelector('img')).toBeNull()
  })

  it('AC-15 — la date est suivie du créneau (matin, après-midi) ; sans date, un tiret sans créneau', async () => {
    const afternoon = { ...summary, id: 5, reference: 'INT-2026-0005', slot: 'AFTERNOON' } as const
    mockApi({ [LIST]: page([summary, afternoon, unscheduled]), [ARTISANS]: [] })
    renderAt('/interventions')

    const rows = (await screen.findAllByRole('row')).slice(1)
    const dateCells = rows.map((row) => within(row).getAllByRole('cell')[4]?.textContent)
    expect(dateCells).toEqual(['15/12/2026 matin', '15/12/2026 après-midi', '—'])
  })

  it('AC-23 — aucun appel pendant la frappe, puis un seul appel avec q 300 ms après la dernière touche, URL à jour et page 0', async () => {
    const api = mockApi({ [LIST]: page([summary], { totalPages: 3, totalElements: 41 }), [ARTISANS]: [] })
    const { user, router } = renderAt('/interventions?page=2')
    await screen.findByText('INT-2026-0003')
    const before = listCalls(api).length

    await user.type(screen.getByLabelText('Rechercher'), 'Durand')
    expect(listCalls(api)).toHaveLength(before)

    await waitFor(() => { expect(listCalls(api).filter((c) => c.search.has('q'))).toHaveLength(1) })
    await pause(400)
    const searched = listCalls(api).filter((c) => c.search.has('q'))
    expect(searched).toHaveLength(1)
    expect(searched[0]?.search.get('q')).toBe('Durand')
    expect(searched[0]?.search.get('page')).toBe('0')
    expect(listCalls(api)).toHaveLength(before + 1)
    expect(router.state.location.search).toBe('?q=Durand')
  })

  it('AC-23 — q de l’URL : champ prérempli et filtre appliqué à l’ouverture ; texte effacé → q disparaît', async () => {
    const api = mockApi({ [LIST]: page([summary]), [ARTISANS]: [] })
    const { user, router } = renderAt('/interventions?q=INT-2026')
    await screen.findByText('INT-2026-0003')

    expect(screen.getByLabelText('Rechercher')).toHaveValue('INT-2026')
    expect(listCalls(api)[0]?.search.get('q')).toBe('INT-2026')

    await user.clear(screen.getByLabelText('Rechercher'))
    await user.type(screen.getByLabelText('Rechercher'), '   ')
    await waitFor(() => {
      expect(router.state.location.search).toBe('')
      expect(listCalls(api).at(-1)?.search.has('q')).toBe(false)
    })
  })

  it('AC-23 — le champ est borné à 100 caractères et un q d’URL plus long est écarté', async () => {
    const api = mockApi({ [LIST]: page([summary]), [ARTISANS]: [] })
    renderAt(`/interventions?q=${'x'.repeat(101)}`)
    await screen.findByText('INT-2026-0003')

    expect(screen.getByLabelText('Rechercher')).toHaveAttribute('maxLength', '100')
    expect(screen.getByLabelText('Rechercher')).toHaveValue('')
    expect(listCalls(api)[0]?.search.has('q')).toBe(false)
  })

  it('AC-24 — choisir « Du » puis « Au » envoie dateFrom et dateTo, les met dans l’URL et revient à la page 0', async () => {
    const api = mockApi({ [LIST]: page([summary], { totalPages: 3, totalElements: 41 }), [ARTISANS]: [] })
    const { user, router } = renderAt('/interventions?page=2')
    await screen.findByText('INT-2026-0003')

    await user.type(screen.getByLabelText('Du'), '2026-12-01')
    await user.type(screen.getByLabelText('Au'), '2026-12-31')

    await waitFor(() => {
      expect(router.state.location.search).toBe('?dateFrom=2026-12-01&dateTo=2026-12-31')
      expect(listCalls(api).at(-1)?.search.toString()).toBe('page=0&dateFrom=2026-12-01&dateTo=2026-12-31')
    })
  })

  it('AC-24 — les dates de l’URL sont appliquées à l’ouverture ; une date d’URL non réelle n’est ni affichée ni envoyée', async () => {
    const api = mockApi({ [LIST]: page([summary]), [ARTISANS]: [] })
    renderAt('/interventions?dateFrom=2026-12-01&dateTo=2026-02-31')
    await screen.findByText('INT-2026-0003')

    expect(screen.getByLabelText('Du')).toHaveValue('2026-12-01')
    expect(screen.getByLabelText('Au')).toHaveValue('')
    expect(listCalls(api)[0]?.search.toString()).toBe('page=0&dateFrom=2026-12-01')
  })

  it('AC-25 — « Du » après « Au » : message sous « Au », aria-invalid, aucun appel ; corriger relance l’appel', async () => {
    const api = mockApi({ [LIST]: page([summary]), [ARTISANS]: [] })
    const { user } = renderAt('/interventions?dateFrom=2026-12-20&dateTo=2026-12-10')

    const to = await screen.findByLabelText('Au')
    expect(to).toHaveAttribute('aria-invalid', 'true')
    expect(to).toHaveAccessibleDescription('La date de fin doit être égale ou postérieure à la date de début.')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    await pause(50)
    expect(listCalls(api)).toHaveLength(0)

    await user.clear(screen.getByLabelText('Du'))
    await screen.findByText('INT-2026-0003')
    expect(listCalls(api)).toHaveLength(1)
    expect(screen.getByLabelText('Au')).toHaveAttribute('aria-invalid', 'false')
  })

  it('AC-28 — un 400 VALIDATION_ERROR de la liste s’affiche sous le filtre concerné', async () => {
    const error = problem(400, 'VALIDATION_ERROR', 'La requête est invalide.', '/api/v1/interventions', [
      { field: 'q', message: 'La recherche fait 100 caractères au plus.' },
    ])
    mockApi({ [LIST]: json(error, 400), [ARTISANS]: [] })
    renderAt('/interventions?q=Durand')

    expect(await screen.findByRole('alert')).toHaveTextContent('La requête est invalide.')
    expect(screen.getByLabelText('Rechercher')).toHaveAccessibleDescription('La recherche fait 100 caractères au plus.')
    expect(screen.getByLabelText('Rechercher')).toHaveAttribute('aria-invalid', 'true')
  })

  it('AC-29 — le métier reçu en anglais s’affiche par son libellé français', async () => {
    mockApi({ [LIST]: page([{ ...summary, trade: 'FLOORING' }]), [ARTISANS]: [] })
    renderAt('/interventions')

    const [, row] = await screen.findAllByRole('row')
    expect(within(row as HTMLElement).getAllByRole('cell')[2]).toHaveTextContent('Revêtement de sol')
  })

  it('AC-47 — filtre client porté par l’URL : customerId envoyé, nom du client affiché ; « Retirer le filtre » le retire', async () => {
    const api = mockApi({ [LIST]: page([summary]), [ARTISANS]: [], 'GET /api/v1/customers/4': { id: 4, name: 'Mme Durand', email: null, phone: null, address: null } })
    const { user, router } = renderAt('/interventions?customerId=4')
    await screen.findByText('INT-2026-0003')

    expect(api.to(LIST)[0]?.search.get('customerId')).toBe('4')
    expect(await screen.findByText('Client : Mme Durand')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Retirer le filtre client' }))

    await waitFor(() => { expect(api.to(LIST).at(-1)?.search.has('customerId')).toBe(false) })
    expect(router.state.location.search).toBe('')
    expect(screen.queryByText('Client : Mme Durand')).not.toBeInTheDocument()
  })
})

