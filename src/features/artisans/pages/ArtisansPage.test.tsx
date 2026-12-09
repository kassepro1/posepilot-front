import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { json, mockApi, sequence } from '../../../test/api'
import { artisan, problem } from '../../../test/fixtures'
import { renderAt } from '../../../test/render'

const LIST = 'GET /api/v1/artisans'
const CREATE = 'POST /api/v1/artisans'
const inactive = { id: 2, name: 'Bois & Fils', trade: 'CARPENTRY', phone: '0478123456', active: false } as const

async function fillForm(user: ReturnType<typeof renderAt>['user'], phone = '0612345678') {
  await user.type(screen.getByLabelText('Nom'), 'Atelier Martin')
  await user.selectOptions(screen.getByLabelText('Métier'), 'Cuisine')
  await user.type(screen.getByLabelText('Téléphone'), phone)
  await user.click(screen.getByRole('button', { name: 'Ajouter l’artisan' }))
}

describe('Artisans', () => {
  it('AC-11 — chaque ligne montre nom, libellé du métier, téléphone et état actif ou inactif', async () => {
    mockApi({ [LIST]: [artisan, inactive] })
    renderAt('/artisans')

    const [, first, second] = (await screen.findAllByRole('row')).map((row) => within(row))
    expect(first?.getByText('Atelier Martin')).toBeInTheDocument()
    expect(first?.getByText('Cuisine')).toBeInTheDocument()
    expect(first?.getByText('06 12 34 56 78')).toBeInTheDocument()
    expect(first?.getByText('Actif')).toBeInTheDocument()
    expect(second?.getByText('Menuiserie')).toBeInTheDocument()
    expect(second?.getByText('Inactif')).toBeInTheDocument()
  })

  it('AC-29 — les quatre métiers reçus en anglais s’affichent en français ; « Cuisine » part en KITCHEN', async () => {
    const trades = [
      { ...artisan, id: 1, name: 'A', trade: 'KITCHEN' },
      { ...artisan, id: 2, name: 'B', trade: 'BATHROOM' },
      { ...artisan, id: 3, name: 'C', trade: 'CARPENTRY' },
      { ...artisan, id: 4, name: 'D', trade: 'FLOORING' },
    ] as const
    const api = mockApi({ [LIST]: trades, [CREATE]: json(artisan, 201) })
    const { user } = renderAt('/artisans')

    const rows = (await screen.findAllByRole('row')).slice(1)
    expect(rows.map((row) => within(row).getAllByRole('cell')[1]?.textContent)).toEqual(['Cuisine', 'Salle de bain', 'Menuiserie', 'Revêtement de sol'])

    await fillForm(user)
    await waitFor(() => { expect(api.to(CREATE)).toHaveLength(1) })
    expect(api.to(CREATE)[0]?.body).toMatchObject({ trade: 'KITCHEN' })
  })

  it('AC-11 — états chargement puis vide', async () => {
    mockApi({ [LIST]: [] })
    renderAt('/artisans')
    expect(screen.getByRole('status')).toHaveTextContent('Chargement des artisans…')
    expect(await screen.findByText(/^Aucun artisan enregistré/)).toBeInTheDocument()
  })

  it('AC-11 — une erreur 500 affiche le detail générique de l’API, sans trace', async () => {
    const failure = problem(500, 'INTERNAL_ERROR', 'Une erreur interne est survenue.', '/api/v1/artisans')
    mockApi({ [LIST]: json(failure, 500) })
    renderAt('/artisans')
    expect(await screen.findByRole('alert')).toHaveTextContent('Une erreur interne est survenue.')
  })

  it('AC-12 — envoie name, trade et phone, recharge la liste et vide le formulaire', async () => {
    const created = { ...artisan, id: 9 }
    const api = mockApi({
      [LIST]: sequence([], [created]),
      [CREATE]: json(created, 201),
    })
    const { user } = renderAt('/artisans')
    await screen.findByText(/^Aucun artisan enregistré/)

    await fillForm(user)

    expect(api.to(CREATE).map((c) => c.body)).toEqual([{ name: 'Atelier Martin', trade: 'KITCHEN', phone: '0612345678' }])
    expect(await screen.findByRole('cell', { name: 'Atelier Martin' })).toBeInTheDocument()
    expect(api.to(LIST)).toHaveLength(2)
    await waitFor(() => { expect(screen.getByLabelText('Nom')).toHaveValue('') })
    expect(screen.getByLabelText('Métier')).toHaveValue('')
    expect(screen.getByLabelText('Téléphone')).toHaveValue('')
  })

  it('AC-12 — un 400 VALIDATION_ERROR affiche chaque message près de son champ', async () => {
    const refusal = problem(400, 'VALIDATION_ERROR', 'La requête est invalide.', '/api/v1/artisans', [
      { field: 'phone', message: 'Le téléphone doit comporter 10 chiffres.' },
      { field: 'name', message: 'Le nom ne doit pas dépasser 100 caractères.' },
    ])
    mockApi({ [LIST]: [], [CREATE]: json(refusal, 400) })
    const { user } = renderAt('/artisans')
    await screen.findByText(/^Aucun artisan enregistré/)

    await fillForm(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('La requête est invalide.')
    expect(screen.getByLabelText('Téléphone')).toHaveAccessibleDescription('Le téléphone doit comporter 10 chiffres.')
    expect(screen.getByLabelText('Téléphone')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Nom')).toHaveAccessibleDescription('Le nom ne doit pas dépasser 100 caractères.')
    expect(screen.getByLabelText('Métier')).not.toHaveAccessibleDescription()
    expect(screen.getByLabelText('Téléphone')).toHaveValue('0612345678')
  })

  it('AC-14 — chaque champ a un libellé et le formulaire se remplit au clavier', async () => {
    const api = mockApi({ [LIST]: [], [CREATE]: json(artisan, 201) })
    const { user } = renderAt('/artisans')
    await screen.findByText(/^Aucun artisan enregistré/)

    await user.click(screen.getByLabelText('Nom'))
    await user.keyboard('Atelier Martin')
    await user.tab()
    expect(screen.getByLabelText('Métier')).toHaveFocus()
    await user.selectOptions(screen.getByLabelText('Métier'), 'Cuisine')
    await user.tab()
    expect(screen.getByLabelText('Téléphone')).toHaveFocus()
    await user.keyboard('0612345678{Enter}')

    await waitFor(() => { expect(api.to(CREATE)).toHaveLength(1) })
  })

  it('AC-26 — formulaire invalide : un message sous chaque champ fautif, aria-invalid et aria-describedby, aucun POST', async () => {
    const api = mockApi({ [LIST]: [], [CREATE]: json(artisan, 201) })
    const { user } = renderAt('/artisans')
    await screen.findByText(/^Aucun artisan enregistré/)

    await user.type(screen.getByLabelText('Nom'), ' A ')
    await user.type(screen.getByLabelText('Téléphone'), '06 12 34 56 78')
    await user.click(screen.getByRole('button', { name: 'Ajouter l’artisan' }))

    const name = screen.getByLabelText('Nom')
    expect(name).toHaveAccessibleDescription('Le nom fait de 2 à 100 caractères.')
    expect(name).toHaveAttribute('aria-invalid', 'true')
    expect(name).toHaveAttribute('aria-describedby', 'artisan-name-helper-text')
    expect(name).toHaveFocus()
    expect(screen.getByLabelText('Métier')).toHaveAccessibleDescription('Le métier est obligatoire.')
    expect(screen.getByLabelText('Téléphone')).toHaveAccessibleDescription('Le téléphone doit comporter 10 chiffres, sans espace.')
    expect(api.to(CREATE)).toHaveLength(0)

    await user.clear(name)
    expect(name).not.toHaveAccessibleDescription()
    await user.type(name, 'x'.repeat(101))
    await user.click(screen.getByRole('button', { name: 'Ajouter l’artisan' }))
    expect(name).toHaveAccessibleDescription('Le nom fait de 2 à 100 caractères.')
    expect(api.to(CREATE)).toHaveLength(0)
  })

  it('AC-26 — nom vide : « Le nom est obligatoire. » ; un formulaire valide part', async () => {
    const api = mockApi({ [LIST]: [], [CREATE]: json(artisan, 201) })
    const { user } = renderAt('/artisans')
    await screen.findByText(/^Aucun artisan enregistré/)

    await user.click(screen.getByRole('button', { name: 'Ajouter l’artisan' }))
    expect(screen.getByLabelText('Nom')).toHaveAccessibleDescription('Le nom est obligatoire.')
    expect(api.to(CREATE)).toHaveLength(0)

    await fillForm(user)
    await waitFor(() => { expect(api.to(CREATE)).toHaveLength(1) })
  })

  it('AC-22 — création en cours : bouton désactivé, ni double-clic ni Entrée ne renvoient', async () => {
    const api = mockApi({ [LIST]: [], [CREATE]: () => new Promise<Response>(() => undefined) })
    const { user } = renderAt('/artisans', { clickThroughDisabled: true })
    await screen.findByText(/^Aucun artisan enregistré/)

    await user.type(screen.getByLabelText('Nom'), 'Atelier Martin')
    await user.selectOptions(screen.getByLabelText('Métier'), 'Cuisine')
    await user.type(screen.getByLabelText('Téléphone'), '0612345678')
    await user.dblClick(screen.getByRole('button', { name: 'Ajouter l’artisan' }))
    await user.type(screen.getByLabelText('Téléphone'), '{Enter}')
    await new Promise((resolve) => setTimeout(resolve, 20))

    expect(api.to(CREATE)).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Ajout…' })).toBeDisabled()
  })

  it('AC-28 — un formulaire valide localement mais refusé par l’API : message serveur sous le champ, saisie gardée, rien d’annoncé comme créé', async () => {
    const refusal = problem(400, 'VALIDATION_ERROR', 'La requête est invalide.', '/api/v1/artisans', [
      { field: 'name', message: 'Le nom fait de 2 à 100 caractères.' },
    ])
    mockApi({ [LIST]: [], [CREATE]: json(refusal, 400) })
    const { user } = renderAt('/artisans')
    await screen.findByText(/^Aucun artisan enregistré/)

    await fillForm(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('La requête est invalide.')
    expect(screen.getByLabelText('Nom')).toHaveAccessibleDescription('Le nom fait de 2 à 100 caractères.')
    expect(screen.getByLabelText('Nom')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Nom')).toHaveValue('Atelier Martin')
    expect(screen.queryByRole('cell', { name: 'Atelier Martin' })).not.toBeInTheDocument()
  })
})
