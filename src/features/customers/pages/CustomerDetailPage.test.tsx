import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { json, mockApi, sequence } from '../../../test/api'
import { customer, legacyCustomer, page, problem, summary } from '../../../test/fixtures'
import { renderAt } from '../../../test/render'

const CARD = 'GET /api/v1/customers/4'
const UPDATE = 'PUT /api/v1/customers/4'
const INTERVENTIONS = 'GET /api/v1/interventions'

describe('Fiche client', () => {
  it('AC-47 — coordonnées du client et ses interventions (E1 avec customerId), sans colonne client', async () => {
    const api = mockApi({ [CARD]: customer, [INTERVENTIONS]: page([summary]) })
    const { user, router } = renderAt('/customers/4')

    expect(await screen.findByRole('heading', { level: 1, name: 'Mme Durand' })).toBeInTheDocument()
    expect(screen.getByText('durand@example.org')).toBeInTheDocument()
    expect(screen.getByText('06 11 22 33 44')).toBeInTheDocument()
    expect(screen.getByText('12 rue des Lilas, 69003 Lyon')).toBeInTheDocument()
    const table = await screen.findByRole('table')
    expect(within(table).getAllByRole('columnheader').map((c) => c.textContent)).toEqual(['Référence', 'Métier', 'Statut', 'Rendez-vous', 'Artisan'])
    await waitFor(() => { expect(api.to(INTERVENTIONS)[0]?.search.get('customerId')).toBe('4') })

    await user.click(within(table).getByRole('link', { name: 'INT-2026-0003' }))
    expect(router.state.location.pathname).toBe('/interventions/3')
  })

  it('AC-47 — client repris sans coordonnées : tirets ; aucune intervention : message', async () => {
    mockApi({ 'GET /api/v1/customers/5': legacyCustomer, [INTERVENTIONS]: page([]) })
    renderAt('/customers/5')

    expect(await screen.findByRole('heading', { level: 1, name: 'M. Faure' })).toBeInTheDocument()
    expect(screen.getAllByText('—')).toHaveLength(3)
    expect(await screen.findByText('Aucune intervention pour ce client.')).toBeInTheDocument()
  })

  it('AC-47 — plus d’une page d’interventions : lien vers la liste filtrée sur le client', async () => {
    mockApi({ [CARD]: customer, [INTERVENTIONS]: page([summary], { totalElements: 25, totalPages: 2 }) })
    const { user, router } = renderAt('/customers/4')

    await user.click(await screen.findByRole('link', { name: 'Voir les 25 interventions' }))
    expect(router.state.location.pathname).toBe('/interventions')
    expect(router.state.location.search).toBe('?customerId=4')
  })

  it('AC-47 — 404 : le detail de l’API dans le bloc d’erreur habituel, aucune donnée', async () => {
    const api = mockApi({ 'GET /api/v1/customers/99': json(problem(404, 'NOT_FOUND', 'Client introuvable.', '/api/v1/customers/99'), 404) })
    renderAt('/customers/99')

    expect(await screen.findByRole('alert')).toHaveTextContent('Client introuvable.')
    expect(api.to(INTERVENTIONS)).toHaveLength(0)
  })

  it('AC-44 — « Modifier » : formulaire prérempli, PUT une seule fois avec les quatre champs, fiche relue, formulaire fermé', async () => {
    const renamed = { ...customer, name: 'Mme Durand-Roux' }
    const api = mockApi({ [CARD]: sequence(customer, renamed), [UPDATE]: renamed, [INTERVENTIONS]: page([]) })
    const { user } = renderAt('/customers/4')
    await user.click(await screen.findByRole('button', { name: 'Modifier' }))

    expect(screen.getByLabelText('Nom')).toHaveValue('Mme Durand')
    expect(screen.getByLabelText('Téléphone')).toHaveValue('0611223344')
    await user.clear(screen.getByLabelText('Nom'))
    await user.type(screen.getByLabelText('Nom'), 'Mme Durand-Roux')
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Mme Durand-Roux' })).toBeInTheDocument()
    expect(api.to(UPDATE).map((c) => c.body)).toEqual([{ name: 'Mme Durand-Roux', email: 'durand@example.org', phone: '0611223344', address: '12 rue des Lilas, 69003 Lyon' }])
    await waitFor(() => { expect(screen.queryByLabelText('Nom')).not.toBeInTheDocument() })
  })

  it('AC-44 — modification invalide : messages sous les champs, aucune requête ; client repris : champs vides à compléter', async () => {
    const api = mockApi({ 'GET /api/v1/customers/5': legacyCustomer, 'PUT /api/v1/customers/5': legacyCustomer, [INTERVENTIONS]: page([]) })
    const { user } = renderAt('/customers/5')
    await user.click(await screen.findByRole('button', { name: 'Modifier' }))

    expect(screen.getByLabelText('E-mail')).toHaveValue('')
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))

    expect(screen.getByLabelText('E-mail')).toHaveAccessibleDescription('L’e-mail est obligatoire.')
    expect(screen.getByLabelText('Adresse')).toHaveAttribute('aria-invalid', 'true')
    expect(api.to('PUT /api/v1/customers/5')).toHaveLength(0)
  })

  it('AC-44 — 409 EMAIL_ALREADY_USED à la modification : detail sous le champ e-mail, formulaire ouvert', async () => {
    const refusal = problem(409, 'EMAIL_ALREADY_USED', 'Un client utilise déjà cette adresse e-mail.', '/api/v1/customers/4')
    mockApi({ [CARD]: customer, [UPDATE]: json(refusal, 409), [INTERVENTIONS]: page([]) })
    const { user } = renderAt('/customers/4')
    await user.click(await screen.findByRole('button', { name: 'Modifier' }))
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))

    await waitFor(() => { expect(screen.getByLabelText('E-mail')).toHaveAccessibleDescription(refusal.detail) })
    expect(screen.getByLabelText('Nom')).toHaveValue('Mme Durand')
  })

  it('AC-48 — un nom de client contenant du HTML s’affiche en texte sur la fiche', async () => {
    const payload = '<img src=x onerror=alert(1)>'
    mockApi({ [CARD]: { ...customer, name: payload }, [INTERVENTIONS]: page([]) })
    renderAt('/customers/4')

    expect(await screen.findByRole('heading', { level: 1, name: payload })).toBeInTheDocument()
    expect(document.querySelector('img')).toBeNull()
  })
})
