import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { json, mockApi, sequence } from '../../../test/api'
import { customer, legacyCustomer, page, problem } from '../../../test/fixtures'
import { renderAt } from '../../../test/render'

const LIST = 'GET /api/v1/customers'
const CREATE = 'POST /api/v1/customers'
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const input = { name: 'M. Lambert', email: 'lambert@example.org', phone: '0622334455', address: '4 avenue Foch, 69006 Lyon' }

async function fillForm(user: ReturnType<typeof renderAt>['user'], values: Partial<typeof input> = input) {
  for (const [label, value] of [['Nom', values.name], ['E-mail', values.email], ['Téléphone', values.phone], ['Adresse', values.address]] as const) {
    if (value) await user.type(screen.getByLabelText(label), value)
  }
  await user.click(screen.getByRole('button', { name: 'Ajouter le client' }))
}

describe('Clients — liste et recherche', () => {
  it('AC-43 — table nom, e-mail, téléphone, adresse ; tiret pour une valeur null ; le nom mène à la fiche', async () => {
    mockApi({ [LIST]: page([customer, legacyCustomer]) })
    const { user, router } = renderAt('/customers')

    const [header, first, second] = await screen.findAllByRole('row')
    expect(within(header as HTMLElement).getAllByRole('columnheader').map((c) => c.textContent)).toEqual(['Nom', 'E-mail', 'Téléphone', 'Adresse'])
    expect(within(first as HTMLElement).getAllByRole('cell').map((c) => c.textContent)).toEqual(['Mme Durand', 'durand@example.org', '06 11 22 33 44', '12 rue des Lilas, 69003 Lyon'])
    expect(within(second as HTMLElement).getAllByRole('cell').map((c) => c.textContent)).toEqual(['M. Faure', '—', '—', '—'])
    expect(screen.getByRole('heading', { level: 1, name: 'Clients' })).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Mme Durand' }))
    expect(router.state.location.pathname).toBe('/customers/4')
  })

  it('AC-43 — chargement, liste vide « Aucun client. », erreur : le detail de l’API', async () => {
    mockApi({ [LIST]: page([]) })
    renderAt('/customers')
    expect(screen.getByRole('status')).toHaveTextContent('Chargement des clients…')
    expect(await screen.findByText('Aucun client.')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('AC-43 — une erreur de la liste affiche le detail de l’API', async () => {
    mockApi({ [LIST]: json(problem(500, 'INTERNAL_ERROR', 'Une erreur interne est survenue.', '/api/v1/customers'), 500) })
    renderAt('/customers')
    expect(await screen.findByRole('alert')).toHaveTextContent('Une erreur interne est survenue.')
  })

  it('AC-43 — recherche : aucun appel pendant la frappe, un seul appel avec q 300 ms après la dernière touche, URL à jour, page 0', async () => {
    const api = mockApi({ [LIST]: page([customer], { totalPages: 3, totalElements: 41 }) })
    const { user, router } = renderAt('/customers?page=2')
    await screen.findByText('Mme Durand')
    const before = api.to(LIST).length
    expect(api.to(LIST)[0]?.search.get('page')).toBe('2')

    await user.type(screen.getByLabelText('Rechercher'), 'Durand')
    expect(api.to(LIST)).toHaveLength(before)

    await waitFor(() => { expect(api.to(LIST).filter((c) => c.search.has('q'))).toHaveLength(1) })
    await pause(400)
    const searched = api.to(LIST).filter((c) => c.search.has('q'))
    expect(searched).toHaveLength(1)
    expect(searched[0]?.search.toString()).toBe('page=0&q=Durand')
    expect(router.state.location.search).toBe('?q=Durand')
  })

  it('AC-43 — paramètres d’URL hors liste blanche jamais envoyés ; recherche vide filtrée : message dédié', async () => {
    const api = mockApi({ [LIST]: page([]) })
    renderAt(`/customers?q=${'x'.repeat(101)}&page=abc`)
    expect(await screen.findByText('Aucun client.')).toBeInTheDocument()
    expect(api.to(LIST)[0]?.search.toString()).toBe('page=0')
  })

  it('AC-43 — « Suivant » demande la page 1', async () => {
    const api = mockApi({ [LIST]: sequence(page([customer], { totalPages: 2, totalElements: 21 }), page([legacyCustomer], { page: 1, totalPages: 2, totalElements: 21 })) })
    const { user } = renderAt('/customers')
    await screen.findByText('Mme Durand')
    expect(screen.getByText('21 clients · page 1 sur 2')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Suivant' }))

    await waitFor(() => { expect(api.to(LIST).at(-1)?.search.get('page')).toBe('1') })
    expect(await screen.findByText('M. Faure')).toBeInTheDocument()
  })

  it('AC-48 — un nom ou une adresse de client contenant du HTML s’affiche en texte, sans être interprété', async () => {
    const payload = '<img src=x onerror=alert(1)>'
    mockApi({ [LIST]: page([{ ...customer, name: payload, address: `${payload} rue` }]) })
    renderAt('/customers')

    expect(await screen.findByText(payload)).toBeInTheDocument()
    expect(screen.getByText(`${payload} rue`)).toBeInTheDocument()
    expect(document.querySelector('img')).toBeNull()
  })
})

describe('Clients — création', () => {
  it('AC-44 — saisie invalide : un message sous chaque champ fautif (aria-invalid, aria-describedby), aucune requête', async () => {
    const api = mockApi({ [LIST]: page([]) })
    const { user } = renderAt('/customers')
    await screen.findByText('Aucun client.')

    await fillForm(user, { name: 'A', email: 'durand.example.org', phone: '061122334', address: '12 r' })

    const expected = {
      Nom: 'Le nom fait de 2 à 120 caractères.',
      'E-mail': 'Saisissez une adresse e-mail valide.',
      Téléphone: 'Le téléphone doit comporter 10 chiffres, sans espace.',
      Adresse: 'L’adresse fait de 5 à 255 caractères.',
    }
    for (const [label, message] of Object.entries(expected)) {
      expect(screen.getByLabelText(label)).toHaveAttribute('aria-invalid', 'true')
      expect(screen.getByLabelText(label)).toHaveAccessibleDescription(message)
    }
    expect(screen.getByLabelText('Nom')).toHaveFocus()
    await pause(50)
    expect(api.to(CREATE)).toHaveLength(0)
  })

  it('AC-44 — saisie valide : POST /customers une seule fois avec les quatre champs, la liste se rafraîchit, le formulaire se vide', async () => {
    const created = { id: 6, ...input }
    let release = () => {}
    const pending = new Promise<void>((resolve) => { release = resolve })
    const api = mockApi({ [LIST]: sequence(page([]), page([created])), [CREATE]: async () => { await pending; return json(created, 201) } })
    const { user } = renderAt('/customers', { clickThroughDisabled: true })
    await screen.findByText('Aucun client.')

    await fillForm(user)
    const button = await screen.findByRole('button', { name: 'Ajout…' })
    expect(button).toBeDisabled()
    await user.click(button) // double clic pendant l'envoi : aucune seconde requête
    release()

    expect(await screen.findByRole('link', { name: 'M. Lambert' })).toBeInTheDocument()
    expect(api.to(CREATE).map((c) => c.body)).toEqual([input])
    expect(api.to(LIST)).toHaveLength(2)
    await waitFor(() => { expect(screen.getByLabelText('Nom')).toHaveValue('') })
    expect(screen.getByLabelText('E-mail')).toHaveValue('')
  })

  it('AC-44 — 400 avec errors[] : chaque message sous son champ, saisie conservée', async () => {
    const refusal = problem(400, 'VALIDATION_ERROR', 'La requête est invalide.', '/api/v1/customers', [
      { field: 'email', message: 'L’adresse e-mail est invalide.' },
      { field: 'address', message: 'L’adresse fait de 5 à 255 caractères.' },
    ])
    mockApi({ [LIST]: page([]), [CREATE]: json(refusal, 400) })
    const { user } = renderAt('/customers')
    await screen.findByText('Aucun client.')

    await fillForm(user)

    await waitFor(() => { expect(screen.getByLabelText('E-mail')).toHaveAccessibleDescription('L’adresse e-mail est invalide.') })
    expect(screen.getByLabelText('E-mail')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Adresse')).toHaveAccessibleDescription('L’adresse fait de 5 à 255 caractères.')
    expect(screen.getByLabelText('Nom')).toHaveValue(input.name)
    expect(screen.getByLabelText('E-mail')).toHaveValue(input.email)
  })

  it('AC-44 — 409 EMAIL_ALREADY_USED : le detail s’affiche sous le champ e-mail, saisie conservée', async () => {
    const refusal = problem(409, 'EMAIL_ALREADY_USED', 'Un client utilise déjà l’adresse lambert@example.org.', '/api/v1/customers')
    mockApi({ [LIST]: page([]), [CREATE]: json(refusal, 409) })
    const { user } = renderAt('/customers')
    await screen.findByText('Aucun client.')

    await fillForm(user)

    await waitFor(() => { expect(screen.getByLabelText('E-mail')).toHaveAccessibleDescription(refusal.detail) })
    expect(screen.getByLabelText('E-mail')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Adresse')).toHaveValue(input.address)
  })
})
