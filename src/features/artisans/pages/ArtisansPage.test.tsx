import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { json, mockApi, sequence } from '../../../test/api'
import { artisan, problem } from '../../../test/fixtures'
import { renderAt } from '../../../test/render'

const LIST = 'GET /api/v1/artisans'
const CREATE = 'POST /api/v1/artisans'
const inactive = { id: 2, name: 'Bois & Fils', trade: 'MENUISERIE', phone: '0478123456', active: false } as const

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

    expect(api.to(CREATE).map((c) => c.body)).toEqual([{ name: 'Atelier Martin', trade: 'CUISINE', phone: '0612345678' }])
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

    await fillForm(user, '12')

    expect(await screen.findByRole('alert')).toHaveTextContent('La requête est invalide.')
    expect(screen.getByLabelText('Téléphone')).toHaveAccessibleDescription('Le téléphone doit comporter 10 chiffres.')
    expect(screen.getByLabelText('Téléphone')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Nom')).toHaveAccessibleDescription('Le nom ne doit pas dépasser 100 caractères.')
    expect(screen.getByLabelText('Métier')).not.toHaveAccessibleDescription()
    expect(screen.getByLabelText('Téléphone')).toHaveValue('12')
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
})
