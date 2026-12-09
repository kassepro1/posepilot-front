import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { json, mockApi, sequence } from '../../../test/api'
import { artisan, problem } from '../../../test/fixtures'
import { renderAt } from '../../../test/render'

const LIST = 'GET /api/v1/artisans'
const CREATE = 'POST /api/v1/artisans'
const inactive = { id: 2, name: 'Bois & Fils', trades: ['CARPENTRY'], phone: '0478123456', active: false, engagementType: 'EMPLOYEE', siret: null, onboardingStatus: 'ACTIVE' } as const
const employeeBody = { name: 'Atelier Martin', trades: ['KITCHEN'], phone: '0612345678', engagementType: 'EMPLOYEE', siret: null }

type User = ReturnType<typeof renderAt>['user']

/** Remplit le formulaire d'un employé (un métier) et l'envoie. */
async function fillForm(user: User, phone = '0612345678') {
  await user.type(screen.getByLabelText('Nom'), 'Atelier Martin')
  await user.click(screen.getByRole('radio', { name: 'Employé' }))
  await user.click(screen.getByRole('checkbox', { name: 'Cuisine' }))
  await user.type(screen.getByLabelText('Téléphone'), phone)
  await user.click(screen.getByRole('button', { name: 'Ajouter l’artisan' }))
}

const trades = () => screen.getByRole('group', { name: 'Métiers' })
/** Saisie collée d'un coup : la frappe touche par touche dépasse 5 s sous charge (L14) ; le clavier est prouvé par AC-14. */
async function fill(user: User, field: HTMLElement, text: string) {
  await user.click(field)
  await user.paste(text)
}
const siretField = () => screen.queryByLabelText('SIRET')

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
    const all = [
      { ...artisan, id: 1, name: 'A', trades: ['KITCHEN'] },
      { ...artisan, id: 2, name: 'B', trades: ['BATHROOM'] },
      { ...artisan, id: 3, name: 'C', trades: ['CARPENTRY'] },
      { ...artisan, id: 4, name: 'D', trades: ['FLOORING'] },
    ] as const
    const api = mockApi({ [LIST]: all, [CREATE]: json(artisan, 201) })
    const { user } = renderAt('/artisans')

    const rows = (await screen.findAllByRole('row')).slice(1)
    expect(rows.map((row) => within(row).getAllByRole('cell')[1]?.textContent)).toEqual(['Cuisine', 'Salle de bain', 'Menuiserie', 'Revêtement de sol'])

    await fillForm(user)
    await waitFor(() => { expect(api.to(CREATE)).toHaveLength(1) })
    expect(api.to(CREATE)[0]?.body).toMatchObject({ trades: ['KITCHEN'] })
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

  it('AC-12 — envoie name, trades, phone, engagementType et siret, recharge la liste et vide le formulaire', async () => {
    const created = { ...artisan, id: 9 }
    const api = mockApi({
      [LIST]: sequence([], [created]),
      [CREATE]: json(created, 201),
    })
    const { user } = renderAt('/artisans')
    await screen.findByText(/^Aucun artisan enregistré/)

    await fillForm(user)

    expect(api.to(CREATE).map((c) => c.body)).toEqual([employeeBody])
    expect(await screen.findByRole('cell', { name: 'Atelier Martin' })).toBeInTheDocument()
    expect(api.to(LIST)).toHaveLength(2)
    await waitFor(() => { expect(screen.getByLabelText('Nom')).toHaveValue('') })
    expect(within(trades()).getAllByRole('checkbox').filter((box) => (box as HTMLInputElement).checked)).toHaveLength(0)
    expect(screen.getByLabelText('Téléphone')).toHaveValue('')
    expect(screen.getByRole('link', { name: 'Ouvrir sa fiche' })).toHaveAttribute('href', '/artisans/9')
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
    expect(trades()).not.toHaveAccessibleDescription()
    expect(screen.getByLabelText('Téléphone')).toHaveValue('0612345678')
  })

  it('AC-14 — chaque champ a un libellé et le formulaire se remplit au clavier', async () => {
    const api = mockApi({ [LIST]: [], [CREATE]: json(artisan, 201) })
    const { user } = renderAt('/artisans')
    await screen.findByText(/^Aucun artisan enregistré/)

    await user.click(screen.getByLabelText('Nom'))
    await user.keyboard('Atelier Martin')
    await user.tab()
    expect(screen.getByRole('radio', { name: 'Employé' })).toHaveFocus()
    await user.keyboard(' ')
    await user.tab()
    expect(screen.getByRole('checkbox', { name: 'Cuisine' })).toHaveFocus()
    await user.keyboard(' ')
    await user.tab()
    await user.tab()
    await user.tab()
    await user.tab()
    expect(screen.getByLabelText('Téléphone')).toHaveFocus()
    await user.keyboard('0612345678{Enter}')

    await waitFor(() => { expect(api.to(CREATE)).toHaveLength(1) })
    expect(api.to(CREATE)[0]?.body).toEqual(employeeBody)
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
    expect(trades()).toHaveAccessibleDescription('Choisissez au moins un métier.')
    expect(screen.getByLabelText('Téléphone')).toHaveAccessibleDescription('Le téléphone doit comporter 10 chiffres, sans espace.')
    expect(screen.getByRole('radiogroup', { name: 'Type d’engagement' })).toHaveAccessibleDescription('Choisissez le type d’engagement.')
    expect(api.to(CREATE)).toHaveLength(0)

    await user.clear(name)
    expect(name).not.toHaveAccessibleDescription()
    await user.paste('x'.repeat(101)) // collé d'un coup : 101 frappes dépassent 5 s sous charge (L14)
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
    await user.click(screen.getByRole('radio', { name: 'Employé' }))
    await user.click(screen.getByRole('checkbox', { name: 'Cuisine' }))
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

describe('Inviter un intervenant (spec 006)', () => {
  it('AC-49 — métiers en cases à cocher, type d’engagement ; SIRET affiché pour « Auto-entrepreneur » seulement', async () => {
    mockApi({ [LIST]: [] })
    const { user } = renderAt('/artisans')
    await screen.findByText(/^Aucun artisan enregistré/)

    expect(within(trades()).getAllByRole('checkbox').map((box) => box.getAttribute('value'))).toEqual(['KITCHEN', 'BATHROOM', 'CARPENTRY', 'FLOORING'])
    expect(within(trades()).getAllByRole('checkbox').map((box) => box.closest('label')?.textContent)).toEqual(['Cuisine', 'Salle de bain', 'Menuiserie', 'Revêtement de sol'])
    const types = screen.getByRole('radiogroup', { name: 'Type d’engagement' })
    expect(within(types).getAllByRole('radio').map((radio) => radio.closest('label')?.textContent)).toEqual(['Employé', 'Auto-entrepreneur'])
    expect(siretField()).not.toBeInTheDocument()

    await user.click(screen.getByRole('radio', { name: 'Auto-entrepreneur' }))
    expect(siretField()).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: 'Employé' }))
    expect(siretField()).not.toBeInTheDocument()
  })

  it('AC-49 — sans métier, ou SIRET vide, de 13 chiffres, avec des lettres, de clé fausse : message sous le champ, aucune requête', async () => {
    const api = mockApi({ [LIST]: [], [CREATE]: json(artisan, 201) })
    const { user } = renderAt('/artisans')
    await screen.findByText(/^Aucun artisan enregistré/)

    await fill(user, screen.getByLabelText('Nom'), 'Atelier Martin')
    await fill(user, screen.getByLabelText('Téléphone'), '0612345678')
    await user.click(screen.getByRole('radio', { name: 'Auto-entrepreneur' }))
    await user.click(screen.getByRole('button', { name: 'Ajouter l’artisan' }))
    expect(trades()).toHaveAccessibleDescription('Choisissez au moins un métier.')
    expect(siretField()).toHaveFocus() // premier champ fautif dans l'ordre du formulaire
    expect(siretField()).toHaveAccessibleDescription('Le SIRET est obligatoire pour un auto-entrepreneur.')
    expect(siretField()).toHaveAttribute('aria-invalid', 'true')

    await fill(user, siretField() as HTMLElement, '81234567600017')
    await user.click(screen.getByRole('button', { name: 'Ajouter l’artisan' }))
    expect(screen.getByRole('checkbox', { name: 'Cuisine' })).toHaveFocus() // seul le métier manque encore
    await user.click(screen.getByRole('checkbox', { name: 'Cuisine' }))
    for (const [typed, message] of [
      ['8123456760001', 'Le SIRET comporte 14 chiffres.'],
      ['8123456760001A', 'Le SIRET comporte 14 chiffres.'],
      ['81234567600018', 'Ce SIRET n’est pas valide : la clé de contrôle ne correspond pas.'],
    ] as const) {
      const field = siretField() as HTMLElement
      await user.clear(field)
      await user.paste(typed)
      await user.click(screen.getByRole('button', { name: 'Ajouter l’artisan' }))
      expect(field).toHaveAccessibleDescription(message)
      expect(field).toHaveFocus()
    }
    expect(api.to(CREATE)).toHaveLength(0)
  })

  it('AC-49 — la clé de contrôle s’annonce en aide pendant la saisie, sans bloquer ni marquer le champ en erreur', async () => {
    mockApi({ [LIST]: [] })
    const { user } = renderAt('/artisans')
    await screen.findByText(/^Aucun artisan enregistré/)
    await user.click(screen.getByRole('radio', { name: 'Auto-entrepreneur' }))
    const field = siretField() as HTMLElement

    expect(field).toHaveAccessibleDescription('14 chiffres ; les espaces sont acceptés.')
    await user.click(field)
    await user.paste('81234567600018')
    expect(field).toHaveAccessibleDescription('La clé de contrôle ne correspond pas : vérifiez les chiffres.')
    expect(field).not.toHaveAttribute('aria-invalid', 'true')
    await user.clear(field)
    await user.paste('812 345 676 00017')
    expect(field).toHaveAccessibleDescription('Clé de contrôle correcte. Le serveur confirmera.')
  })

  it('AC-49 — saisie valide : un seul POST avec name, trades, phone, engagementType et le SIRET sans espaces ; double clic sans effet', async () => {
    let release: (response: Response) => void = () => undefined
    const api = mockApi({ [LIST]: [], [CREATE]: () => new Promise<Response>((resolve) => { release = resolve }) })
    const { user } = renderAt('/artisans', { clickThroughDisabled: true })
    await screen.findByText(/^Aucun artisan enregistré/)

    await fill(user, screen.getByLabelText('Nom'), 'Atelier Martin')
    await user.click(screen.getByRole('radio', { name: 'Auto-entrepreneur' }))
    await fill(user, siretField() as HTMLElement, '812 345 676 00017')
    await user.click(screen.getByRole('checkbox', { name: 'Cuisine' }))
    await user.click(screen.getByRole('checkbox', { name: 'Salle de bain' }))
    await fill(user, screen.getByLabelText('Téléphone'), '0612345678')
    await user.dblClick(screen.getByRole('button', { name: 'Ajouter l’artisan' }))

    expect(screen.getByRole('button', { name: 'Ajout…' })).toBeDisabled()
    expect(api.to(CREATE).map((c) => c.body)).toEqual([
      { name: 'Atelier Martin', trades: ['KITCHEN', 'BATHROOM'], phone: '0612345678', engagementType: 'SELF_EMPLOYED', siret: '81234567600017' },
    ])
    release(json({ ...artisan, id: 9, onboardingStatus: 'INVITED' }, 201))
    expect(await screen.findByRole('link', { name: 'Ouvrir sa fiche' })).toBeInTheDocument()
  })

  it('AC-49 — repasser à « Employé » après avoir saisi un SIRET : le champ disparaît et siret part à null', async () => {
    const api = mockApi({ [LIST]: [], [CREATE]: json(artisan, 201) })
    const { user } = renderAt('/artisans')
    await screen.findByText(/^Aucun artisan enregistré/)

    await fill(user, screen.getByLabelText('Nom'), 'Atelier Martin')
    await user.click(screen.getByRole('radio', { name: 'Auto-entrepreneur' }))
    await fill(user, siretField() as HTMLElement, '81234567600018')
    await user.click(screen.getByRole('radio', { name: 'Employé' }))
    expect(siretField()).not.toBeInTheDocument()
    await user.click(screen.getByRole('checkbox', { name: 'Cuisine' }))
    await fill(user, screen.getByLabelText('Téléphone'), '0612345678')
    await user.click(screen.getByRole('button', { name: 'Ajouter l’artisan' }))

    await waitFor(() => { expect(api.to(CREATE)).toHaveLength(1) })
    expect(api.to(CREATE)[0]?.body).toEqual(employeeBody)
  })

  it('AC-49 — 400 errors[] sous les champs (métiers, SIRET) ; 409 SIRET_ALREADY_USED : detail sous le champ SIRET', async () => {
    const invalid = problem(400, 'VALIDATION_ERROR', 'La requête est invalide.', '/api/v1/artisans', [
      { field: 'trades', message: 'Un métier ne peut figurer qu’une fois.' },
      { field: 'siret', message: 'Le SIRET est invalide.' },
    ])
    const taken = problem(409, 'SIRET_ALREADY_USED', 'Ce SIRET est déjà porté par l’artisan Atelier Martin.', '/api/v1/artisans')
    mockApi({ [LIST]: [], [CREATE]: sequence(json(invalid, 400), json(taken, 409)) })
    const { user } = renderAt('/artisans')
    await screen.findByText(/^Aucun artisan enregistré/)

    await user.type(screen.getByLabelText('Nom'), 'Atelier Martin')
    await user.click(screen.getByRole('radio', { name: 'Auto-entrepreneur' }))
    await user.type(siretField() as HTMLElement, '81234567600017')
    await user.click(screen.getByRole('checkbox', { name: 'Cuisine' }))
    await user.type(screen.getByLabelText('Téléphone'), '0612345678')
    await user.click(screen.getByRole('button', { name: 'Ajouter l’artisan' }))

    await waitFor(() => { expect(siretField()).toHaveAccessibleDescription('Le SIRET est invalide.') })
    expect(trades()).toHaveAccessibleDescription('Un métier ne peut figurer qu’une fois.')

    await user.click(screen.getByRole('button', { name: 'Ajouter l’artisan' }))
    await waitFor(() => { expect(siretField()).toHaveAccessibleDescription('Ce SIRET est déjà porté par l’artisan Atelier Martin.') })
    expect(siretField()).toHaveAttribute('aria-invalid', 'true')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

describe('Table des artisans (spec 006)', () => {
  const statuses = ['INVITED', 'DOCUMENTS_PENDING', 'UNDER_REVIEW', 'ACTIVE', 'REJECTED'] as const

  it('AC-50 — nom (lien vers la fiche), métiers en français, type, téléphone, statut en badge avec libellé', async () => {
    const many = statuses.map((onboardingStatus, index) => ({
      ...artisan, id: index + 1, name: `Artisan ${String(index + 1)}`, onboardingStatus,
      trades: index === 0 ? ['KITCHEN', 'BATHROOM'] : ['FLOORING'],
      engagementType: index === 0 ? 'SELF_EMPLOYED' : 'EMPLOYEE',
    }))
    mockApi({ [LIST]: many })
    renderAt('/artisans')

    const table = await screen.findByRole('table')
    expect(within(table).getAllByRole('columnheader').map((c) => c.textContent)).toEqual(['Nom', 'Métiers', 'Type', 'Téléphone', 'Statut', 'État'])
    const rows = within(table).getAllByRole('row').slice(1)
    expect(within(rows[0] as HTMLElement).getByRole('link', { name: 'Artisan 1' })).toHaveAttribute('href', '/artisans/1')
    expect(within(rows[0] as HTMLElement).getByText('Cuisine, Salle de bain')).toBeInTheDocument()
    expect(within(rows[0] as HTMLElement).getByText('Auto-entrepreneur')).toBeInTheDocument()
    expect(within(rows[1] as HTMLElement).getByText('Employé')).toBeInTheDocument()
    const badges = rows.map((row) => within(row).getAllByRole('cell')[4]?.querySelector('.MuiChip-label')?.textContent)
    expect(badges).toEqual(['Invité', 'Pièces attendues', 'À contrôler', 'Validé', 'Refusé'])
  })

  it('AC-50 — le filtre « Statut » envoie onboardingStatus ; « Tous les statuts » le retire ; liste vide filtrée', async () => {
    const api = mockApi({ [LIST]: sequence([artisan], [], [artisan]) })
    const { user } = renderAt('/artisans')
    await screen.findByRole('link', { name: 'Atelier Martin' })
    expect(api.to(LIST)[0]?.search.toString()).toBe('')

    const filter = screen.getByLabelText('Statut')
    expect([...filter.querySelectorAll('option')].map((o) => o.textContent)).toEqual(['Tous les statuts', 'Invité', 'Pièces attendues', 'À contrôler', 'Validé', 'Refusé'])
    await user.selectOptions(filter, 'À contrôler')
    expect(await screen.findByText('Aucun artisan à ce statut.')).toBeInTheDocument()
    expect(api.to(LIST)[1]?.search.toString()).toBe('onboardingStatus=UNDER_REVIEW')

    await user.selectOptions(filter, 'Tous les statuts')
    await screen.findByRole('link', { name: 'Atelier Martin' })
    expect(api.to(LIST).at(-1)?.search.toString()).toBe('')
  })
})
