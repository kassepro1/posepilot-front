import { screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { json, mockApi } from '../../../test/api'
import { artisan, customer, legacyCustomer, me, page, problem, summary, toSchedule } from '../../../test/fixtures'
import { renderAt } from '../../../test/render'

const CUSTOMERS = 'GET /api/v1/customers'
const CREATE = 'POST /api/v1/interventions'
const CREATE_CUSTOMER = 'POST /api/v1/customers'
const created = { ...toSchedule, id: 13, reference: 'INT-2026-0013' }
const routes = { [CUSTOMERS]: page([customer, legacyCustomer]), [CREATE]: json(created, 201), 'GET /api/v1/interventions/13': created }
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

type User = ReturnType<typeof renderAt>['user']
const submit = (user: User) => user.click(screen.getByRole('button', { name: 'Créer l’intervention' }))

describe('Nouvelle intervention', () => {
  it('AC-45 — recherche de client temporisée : aucun appel pendant la frappe, un seul E12 avec q 300 ms après la dernière touche', async () => {
    const api = mockApi(routes)
    const { user } = renderAt('/interventions/new')
    expect(await screen.findByRole('heading', { level: 1, name: 'Nouvelle intervention' })).toBeInTheDocument()
    await screen.findByRole('option', { name: /Mme Durand/ })
    const before = api.to(CUSTOMERS).length

    await user.type(screen.getByLabelText('Rechercher un client'), 'Dur')
    expect(api.to(CUSTOMERS)).toHaveLength(before)
    await waitFor(() => { expect(api.to(CUSTOMERS).filter((c) => c.search.get('q') === 'Dur')).toHaveLength(1) })
    await pause(400)
    expect(api.to(CUSTOMERS)).toHaveLength(before + 1)
  })

  it('AC-45 — choisir un client : adresse préremplie et modifiable ; POST une fois avec customerId, address, trade ; arrivée sur le détail créé', async () => {
    const api = mockApi(routes)
    const { user, router } = renderAt('/interventions/new')
    await screen.findByRole('option', { name: /Mme Durand/ })

    await user.selectOptions(screen.getByLabelText('Client'), 'Mme Durand · durand@example.org')
    expect(screen.getByLabelText('Adresse du chantier')).toHaveValue('12 rue des Lilas, 69003 Lyon')
    await user.clear(screen.getByLabelText('Adresse du chantier'))
    await user.type(screen.getByLabelText('Adresse du chantier'), '3 rue Neuve, 69001 Lyon')
    await user.selectOptions(screen.getByLabelText('Métier'), 'Cuisine')
    await submit(user)

    await waitFor(() => { expect(router.state.location.pathname).toBe('/interventions/13') })
    expect(api.to(CREATE).map((c) => c.body)).toEqual([{ customerId: 4, address: '3 rue Neuve, 69001 Lyon', trade: 'KITCHEN' }])
    expect(await screen.findByRole('heading', { level: 1, name: 'INT-2026-0013' })).toBeInTheDocument()
  })

  it('AC-45 — sans client, adresse de moins de 5 caractères, sans métier : message sous chaque champ, aucune requête', async () => {
    const api = mockApi(routes)
    const { user } = renderAt('/interventions/new')
    await screen.findByRole('option', { name: /Mme Durand/ })

    await user.type(screen.getByLabelText('Adresse du chantier'), '12 r')
    await submit(user)

    expect(screen.getByLabelText('Client')).toHaveAccessibleDescription('Choisissez un client.')
    expect(screen.getByLabelText('Client')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Adresse du chantier')).toHaveAccessibleDescription('L’adresse fait de 5 à 255 caractères.')
    expect(screen.getByLabelText('Métier')).toHaveAccessibleDescription('Le métier est obligatoire.')
    expect(screen.getByLabelText('Client')).toHaveFocus()
    await pause(50)
    expect(api.to(CREATE)).toHaveLength(0)
  })

  it('AC-45 — client repris sans adresse : l’adresse du chantier reste à saisir', async () => {
    mockApi(routes)
    const { user } = renderAt('/interventions/new')
    await screen.findByRole('option', { name: /M\. Faure/ })

    await user.selectOptions(screen.getByLabelText('Client'), 'M. Faure')
    expect(screen.getByLabelText('Adresse du chantier')).toHaveValue('')
  })

  it('AC-45 — 400 errors[] : sous le champ ; saisie conservée', async () => {
    const refusal = problem(400, 'VALIDATION_ERROR', 'La requête est invalide.', '/api/v1/interventions', [{ field: 'address', message: 'L’adresse fait de 5 à 255 caractères.' }])
    mockApi({ ...routes, [CREATE]: json(refusal, 400) })
    const { user } = renderAt('/interventions/new')
    await screen.findByRole('option', { name: /Mme Durand/ })
    await user.selectOptions(screen.getByLabelText('Client'), 'Mme Durand · durand@example.org')
    await user.selectOptions(screen.getByLabelText('Métier'), 'Cuisine')
    await submit(user)

    await waitFor(() => { expect(screen.getByLabelText('Adresse du chantier')).toHaveAccessibleDescription('L’adresse fait de 5 à 255 caractères.') })
    expect(screen.getByLabelText('Client')).toHaveValue('4')
    expect(screen.getByLabelText('Métier')).toHaveValue('KITCHEN')
  })

  it('AC-45 — 404 (client supprimé entre-temps) : le detail en bloc, saisie conservée', async () => {
    const refusal = problem(404, 'NOT_FOUND', 'Client introuvable.', '/api/v1/interventions')
    mockApi({ ...routes, [CREATE]: json(refusal, 404) })
    const { user, router } = renderAt('/interventions/new')
    await screen.findByRole('option', { name: /Mme Durand/ })
    await user.selectOptions(screen.getByLabelText('Client'), 'Mme Durand · durand@example.org')
    await user.selectOptions(screen.getByLabelText('Métier'), 'Salle de bain')
    await submit(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('Client introuvable.')
    expect(router.state.location.pathname).toBe('/interventions/new')
    expect(screen.getByLabelText('Adresse du chantier')).toHaveValue('12 rue des Lilas, 69003 Lyon')
  })

  it('AC-45 — double clic : une seule requête, bouton désactivé pendant l’envoi', async () => {
    let release = () => {}
    const pending = new Promise<void>((resolve) => { release = resolve })
    const api = mockApi({ ...routes, [CREATE]: async () => { await pending; return json(created, 201) } })
    const { user } = renderAt('/interventions/new', { clickThroughDisabled: true })
    await screen.findByRole('option', { name: /Mme Durand/ })
    await user.selectOptions(screen.getByLabelText('Client'), 'Mme Durand · durand@example.org')
    await user.selectOptions(screen.getByLabelText('Métier'), 'Cuisine')

    await submit(user)
    const button = await screen.findByRole('button', { name: 'Création…' })
    expect(button).toBeDisabled()
    await user.click(button)
    release()

    await screen.findByRole('heading', { level: 1, name: 'INT-2026-0013' })
    expect(api.to(CREATE)).toHaveLength(1)
  })

  it('AC-45 — client absent : « Nouveau client » le crée sur place, il est choisi et son adresse préremplie', async () => {
    const lambert = { id: 6, name: 'M. Lambert', email: 'lambert@example.org', phone: '0622334455', address: '4 avenue Foch, 69006 Lyon' }
    const api = mockApi({ ...routes, [CREATE_CUSTOMER]: json(lambert, 201) })
    const { user } = renderAt('/interventions/new')
    await screen.findByRole('option', { name: /Mme Durand/ })

    await user.click(screen.getByRole('button', { name: 'Nouveau client' }))
    await user.type(screen.getByLabelText('Nom'), lambert.name)
    await user.type(screen.getByLabelText('E-mail'), lambert.email)
    await user.type(screen.getByLabelText('Téléphone'), lambert.phone)
    await user.type(screen.getByLabelText('Adresse'), lambert.address)
    await user.click(screen.getByRole('button', { name: 'Ajouter le client' }))

    await waitFor(() => { expect(screen.getByLabelText('Client')).toHaveValue('6') })
    expect(api.to(CREATE_CUSTOMER)).toHaveLength(1)
    expect(screen.getByLabelText('Adresse du chantier')).toHaveValue(lambert.address)
    expect(screen.queryByLabelText('Nom')).not.toBeInTheDocument()
  })

  it('AC-45 — le bouton « Nouvelle intervention » est sur la liste pour qui a l’entrée « Clients », et y mène', async () => {
    mockApi({ ...routes, 'GET /api/v1/interventions': page([summary]), 'GET /api/v1/artisans': [artisan] })
    const { user, router } = renderAt('/interventions')

    await user.click(await screen.findByRole('link', { name: 'Nouvelle intervention' }))
    expect(router.state.location.pathname).toBe('/interventions/new')
  })

  it('AC-45 — sans l’entrée « Clients » (intervenant), pas de bouton de création', async () => {
    mockApi({ 'GET /api/v1/interventions': page([summary]), 'GET /api/v1/artisans': [artisan] })
    renderAt('/interventions', { me: me.ARTISAN })

    expect(await screen.findByText('INT-2026-0003')).toBeInTheDocument()
    expect(await screen.findByText('Atelier Martin', { selector: '[data-testid="user-name"]' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Nouvelle intervention' })).not.toBeInTheDocument()
  })
})
