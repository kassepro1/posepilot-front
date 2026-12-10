import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { json, mockApi, sequence } from '../../../test/api'
import { artisanProfile, availability, problem, unavailabilityConflict } from '../../../test/fixtures'
import { renderAt } from '../../../test/render'
import { PROBLEM_CODE_LABELS } from '../../../shared/ui/labels'

const GET = 'GET /api/v1/artisans/1/availability'
const PROFILE = 'GET /api/v1/artisans/1'
const WEEKLY = 'PUT /api/v1/artisans/1/availability/weekly'
const ADD = 'POST /api/v1/artisans/1/unavailabilities'
const REMOVE = 'DELETE /api/v1/artisans/1/unavailabilities/12'
const URL = '/artisans/1/availability'

const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']
const routes = { [GET]: availability, [PROFILE]: artisanProfile }

const grid = () => screen.getByRole('table', { name: 'Semaine type' })
const box = (name: string) => within(grid()).getByRole('checkbox', { name })
const form = () => screen.getByRole('form', { name: 'Déclarer une absence' })
const list = () => screen.getByRole('table', { name: 'Absences prévues' })
const rowsOf = (table: HTMLElement) => within(table).getAllByRole('row').slice(1).map((row) => within(row).getAllByRole('cell').map((cell) => cell.textContent))

async function fillAbsence(user: ReturnType<typeof renderAt>['user'], { from = '2026-12-21', to = '2027-01-01', slot = '', reason = 'Congés' } = {}) {
  const fields = within(await screen.findByRole('form', { name: 'Déclarer une absence' }))
  if (from) await user.type(fields.getByLabelText('Du'), from)
  if (to) await user.type(fields.getByLabelText('Au'), to)
  if (slot) await user.selectOptions(fields.getByLabelText('Demi-journées'), slot)
  if (reason) {
    await user.click(fields.getByLabelText('Motif (facultatif)'))
    await user.paste(reason)
  }
}
const declare = (user: ReturnType<typeof renderAt>['user']) => user.click(within(form()).getByRole('button', { name: 'Déclarer l’absence' }))

// « Aujourd'hui » figé (seul Date est simulé : les délais restent réels pour waitFor).
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-09T10:00:00') }) })
afterEach(() => { vi.useRealTimers() })

describe('Disponibilités : semaine type', () => {
  it('AC-65 — grille 7 jours × 2 demi-journées en cases à cocher nommées (« Lundi matin »), cochées selon weekly', async () => {
    mockApi(routes)
    renderAt(URL)

    expect(await screen.findByRole('heading', { level: 1, name: 'Disponibilités' })).toBeInTheDocument()
    expect(within(grid()).getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual(['Demi-journée', ...DAYS])
    expect(within(grid()).getAllByRole('rowheader').map((cell) => cell.textContent)).toEqual(['Matin', 'Après-midi'])
    const boxes = within(grid()).getAllByRole('checkbox')
    expect(boxes.map((b) => b.getAttribute('aria-label'))).toEqual([
      ...DAYS.map((day) => `${day} matin`),
      ...DAYS.map((day) => `${day} après-midi`),
    ])
    expect(boxes.filter((b) => (b as HTMLInputElement).checked).map((b) => b.getAttribute('aria-label'))).toEqual(['Lundi matin', 'Lundi après-midi'])
    // Aucune disponibilité calculée : l'absence du 21/12 au 01/01 ne décoche rien dans la semaine type.
    expect(box('Lundi matin')).toBeChecked()
  })

  it('AC-65 — cocher, décocher (clavier compris) puis « Enregistrer » : un seul PUT avec toutes les cases cochées et la version', async () => {
    const saved = { ...availability, version: 4, weekly: [{ dayOfWeek: 'MONDAY', slot: 'MORNING' }, { dayOfWeek: 'TUESDAY', slot: 'MORNING' }] }
    let release: (response: Response) => void = () => undefined
    const api = mockApi({ ...routes, [WEEKLY]: () => new Promise<Response>((resolve) => { release = resolve }) })
    const { user } = renderAt(URL, { clickThroughDisabled: true })

    const save = await screen.findByRole('button', { name: 'Enregistrer la semaine type' })
    expect(save).toBeDisabled() // rien à enregistrer tant que rien n'a changé
    await user.click(box('Mardi matin'))
    box('Lundi après-midi').focus()
    await user.keyboard(' ')
    expect(box('Lundi après-midi')).not.toBeChecked()
    expect(screen.getByText('Modifications non enregistrées.')).toBeInTheDocument()

    await user.dblClick(save)
    expect(screen.getByRole('button', { name: 'Enregistrement…' })).toBeDisabled()
    expect(api.to(WEEKLY)).toHaveLength(1)
    expect(api.to(WEEKLY)[0]?.body).toEqual({ weekly: [{ dayOfWeek: 'MONDAY', slot: 'MORNING' }, { dayOfWeek: 'TUESDAY', slot: 'MORNING' }], version: 3 })

    release(json(saved))
    expect(await screen.findByText('Semaine type enregistrée.')).toBeInTheDocument()
    expect(box('Mardi matin')).toBeChecked()
    expect(box('Lundi après-midi')).not.toBeChecked()
    expect(screen.getByRole('button', { name: 'Enregistrer la semaine type' })).toBeDisabled()
    expect(api.to(WEEKLY)).toHaveLength(1)
  })

  it('AC-65 — « Annuler les modifications » remet la grille reçue, sans requête', async () => {
    const api = mockApi(routes)
    const { user } = renderAt(URL)

    await user.click(await screen.findByRole('checkbox', { name: 'Samedi matin' }))
    await user.click(screen.getByRole('button', { name: 'Annuler les modifications' }))

    expect(box('Samedi matin')).not.toBeChecked()
    expect(screen.queryByText('Modifications non enregistrées.')).not.toBeInTheDocument()
    expect(api.to(WEEKLY)).toHaveLength(0)
  })

  it('AC-65 — 409 STALE_VERSION : « modifiées entre-temps » + « Recharger » relit E32 ; la saisie n’est jamais renvoyée seule', async () => {
    const stale = json(problem(409, 'STALE_VERSION', 'Version 3 périmée.', '/api/v1/artisans/1/availability/weekly'), 409)
    const fresh = { ...availability, version: 5, weekly: [{ dayOfWeek: 'FRIDAY', slot: 'MORNING' }] }
    const api = mockApi({ ...routes, [GET]: sequence(availability, fresh), [WEEKLY]: stale })
    const { user } = renderAt(URL)

    await user.click(await screen.findByRole('checkbox', { name: 'Mardi matin' }))
    await user.click(screen.getByRole('button', { name: 'Enregistrer la semaine type' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Les disponibilités ont été modifiées entre-temps.')
    expect(box('Mardi matin')).toBeChecked() // saisie conservée jusqu'au rechargement
    await user.click(within(alert).getByRole('button', { name: 'Recharger' }))

    await waitFor(() => { expect(box('Vendredi matin')).toBeChecked() })
    expect(box('Mardi matin')).not.toBeChecked()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(api.to(GET)).toHaveLength(2)
    expect(api.to(WEEKLY)).toHaveLength(1)
  })

  it('AC-67 — conflit sur la semaine type : detail, rendez-vous en lien, consigne « déplanifier d’abord », aucun contournement', async () => {
    const conflict = unavailabilityConflict('/api/v1/artisans/1/availability/weekly')
    mockApi({ ...routes, [WEEKLY]: json(conflict, 409) })
    const { user } = renderAt(URL)

    await user.click(await screen.findByRole('checkbox', { name: 'Lundi matin' }))
    await user.click(screen.getByRole('button', { name: 'Enregistrer la semaine type' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(conflict.detail)
    expect(within(alert).getByRole('link', { name: 'INT-2026-0005' })).toHaveAttribute('href', '/interventions/5')
    expect(within(alert).getByRole('listitem')).toHaveTextContent('INT-2026-0005 · 22/12/2026 matin')
    expect(alert).toHaveTextContent('déplanifiez ou replanifiez d’abord ces rendez-vous')
    expect(box('Lundi matin')).not.toBeChecked() // saisie conservée
    expect(screen.queryByRole('button', { name: /forcer|ignorer|outre|quand même/i })).not.toBeInTheDocument()
  })
})

describe('Disponibilités : absences', () => {
  it('AC-68 — liste : période, demi-journées ou « Journées entières », motif ; vide : un message', async () => {
    const unavailabilities = [
      ...availability.unavailabilities,
      { id: 13, dateFrom: '2027-01-15', dateTo: '2027-01-15', slot: 'MORNING', reason: null },
    ]
    mockApi({ ...routes, [GET]: { ...availability, unavailabilities } })
    renderAt(URL)

    await screen.findByRole('table', { name: 'Absences prévues' })
    expect(within(list()).getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual(['Période', 'Demi-journées', 'Motif', 'Action'])
    expect(rowsOf(list())).toEqual([
      ['Du 21/12/2026 au 01/01/2027', 'Journées entières', 'Congés', 'Retirer'],
      ['Le 15/01/2027', 'Matin', '—', 'Retirer'],
    ])
  })

  it('AC-68 — aucune absence : « Aucune absence prévue. »', async () => {
    mockApi({ ...routes, [GET]: { ...availability, unavailabilities: [] } })
    renderAt(URL)

    expect(await screen.findByText('Aucune absence prévue.')).toBeInTheDocument()
    expect(screen.queryByRole('table', { name: 'Absences prévues' })).not.toBeInTheDocument()
  })

  it('AC-68 — « Retirer » demande confirmation dans la page ; « Annuler » ne retire rien', async () => {
    const api = mockApi(routes)
    const { user } = renderAt(URL)

    await user.click(await screen.findByRole('button', { name: 'Retirer l’absence du 21/12/2026 au 01/01/2027' }))
    const confirm = screen.getByRole('region', { name: 'Retirer l’absence du 21/12/2026 au 01/01/2027 ?' })
    expect(confirm).toHaveTextContent('Congés')
    await user.click(within(confirm).getByRole('button', { name: 'Annuler' }))

    expect(screen.queryByRole('region', { name: /^Retirer l’absence/ })).not.toBeInTheDocument()
    expect(api.to(REMOVE)).toHaveLength(0)
  })

  it('AC-68 — confirmation : un seul DELETE, la liste se relit ; un 204 sur une ligne déjà retirée ne montre aucune erreur', async () => {
    let release: (response: Response) => void = () => undefined
    const api = mockApi({
      ...routes,
      [GET]: sequence(availability, { ...availability, unavailabilities: [] }),
      [REMOVE]: () => new Promise<Response>((resolve) => { release = resolve }),
    })
    const { user } = renderAt(URL, { clickThroughDisabled: true })

    await user.click(await screen.findByRole('button', { name: 'Retirer l’absence du 21/12/2026 au 01/01/2027' }))
    await user.dblClick(screen.getByRole('button', { name: 'Confirmer le retrait' }))
    expect(screen.getByRole('button', { name: 'Retrait…' })).toBeDisabled()
    expect(api.to(REMOVE)).toHaveLength(1)

    release(new Response(null, { status: 204 })) // idempotent : qu'elle existe encore ou non
    expect(await screen.findByText('Aucune absence prévue.')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(api.to(GET)).toHaveLength(2)
    expect(api.to(REMOVE)).toHaveLength(1)
  })

  it('AC-68 — un motif contenant du HTML s’affiche en texte', async () => {
    const reason = '<img src=x onerror="alert(1)">Congés'
    mockApi({ ...routes, [GET]: { ...availability, unavailabilities: [{ ...availability.unavailabilities[0], reason }] } })
    renderAt(URL)

    expect(await screen.findByText(reason)).toBeInTheDocument()
    expect(document.querySelector('main img')).toBeNull()
  })

  it('AC-66 — saisie invalide : messages sous les champs, focus sur le premier, aucune requête', async () => {
    const api = mockApi(routes)
    const { user } = renderAt(URL)
    await fillAbsence(user, { from: '2026-12-08', to: '2026-12-01', reason: 'x'.repeat(201) })

    await declare(user)

    const fields = within(form())
    expect(fields.getByLabelText('Du')).toHaveAccessibleDescription('Choisissez aujourd’hui ou une date à venir.')
    expect(fields.getByLabelText('Du')).toHaveAttribute('aria-invalid', 'true')
    expect(fields.getByLabelText('Du')).toHaveFocus()
    expect(fields.getByLabelText('Au')).toHaveAccessibleDescription('La date de fin doit être égale ou postérieure à la date de début.')
    expect(fields.getByLabelText('Motif (facultatif)')).toHaveAccessibleDescription('Le motif fait 200 caractères au plus.')
    expect(api.to(ADD)).toHaveLength(0)
  })

  it('AC-66 — « du » vide et période au-delà d’un an : messages, aucune requête', async () => {
    const api = mockApi(routes)
    const { user } = renderAt(URL)
    await fillAbsence(user, { from: '', to: '2027-12-10', reason: '' })

    await declare(user)

    expect(within(form()).getByLabelText('Du')).toHaveAccessibleDescription('La date de début est obligatoire.')
    expect(within(form()).getByLabelText('Au')).toHaveAccessibleDescription('Choisissez une date à un an au plus.')
    expect(api.to(ADD)).toHaveLength(0)
  })

  it('AC-66 — saisie valide : un seul POST (slot null pour les journées entières), la liste se met à jour et le formulaire se vide', async () => {
    const added = { ...availability, version: 4, unavailabilities: [...availability.unavailabilities, { id: 14, dateFrom: '2027-02-01', dateTo: '2027-02-05', slot: null, reason: 'Formation' }] }
    let release: (response: Response) => void = () => undefined
    const api = mockApi({ ...routes, [ADD]: () => new Promise<Response>((resolve) => { release = resolve }) })
    const { user } = renderAt(URL, { clickThroughDisabled: true })
    await fillAbsence(user, { from: '2027-02-01', to: '2027-02-05', reason: ' Formation ' })

    await user.dblClick(within(form()).getByRole('button', { name: 'Déclarer l’absence' }))
    expect(within(form()).getByRole('button', { name: 'Envoi…' })).toBeDisabled()
    expect(api.to(ADD).map((c) => c.body)).toEqual([{ dateFrom: '2027-02-01', dateTo: '2027-02-05', slot: null, reason: 'Formation' }])

    release(json(added, 201))
    await waitFor(() => { expect(rowsOf(list())).toHaveLength(2) })
    expect(rowsOf(list())[1]).toEqual(['Du 01/02/2027 au 05/02/2027', 'Journées entières', 'Formation', 'Retirer'])
    expect(within(form()).getByLabelText('Du')).toHaveValue('')
    expect(api.to(ADD)).toHaveLength(1)
  })

  it('AC-66 — une demi-journée choisie part en slot ; motif vide → null', async () => {
    const api = mockApi({ ...routes, [ADD]: json(availability, 201) })
    const { user } = renderAt(URL)
    await fillAbsence(user, { from: '2027-02-01', to: '2027-02-01', slot: 'Après-midi', reason: '' })

    await declare(user)

    await waitFor(() => { expect(api.to(ADD).map((c) => c.body)).toEqual([{ dateFrom: '2027-02-01', dateTo: '2027-02-01', slot: 'AFTERNOON', reason: null }]) })
  })

  it('AC-66 — 400 DATE_IN_PAST ou DATE_TOO_FAR : sous « Du » ; errors[] : sous leurs champs', async () => {
    const past = problem(400, 'DATE_IN_PAST', 'La date de début est passée.', '/api/v1/artisans/1/unavailabilities')
    const invalid = problem(400, 'VALIDATION_ERROR', 'La requête est invalide.', '/api/v1/artisans/1/unavailabilities', [
      { field: 'dateTo', message: 'La date de fin doit suivre la date de début.' },
      { field: 'reason', message: 'Le motif fait 200 caractères au plus.' },
    ])
    mockApi({ ...routes, [ADD]: sequence(json(past, 400), json(invalid, 400)) })
    const { user } = renderAt(URL)
    await fillAbsence(user)

    await declare(user)
    await waitFor(() => { expect(within(form()).getByLabelText('Du')).toHaveAccessibleDescription('La date de début est passée.') })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    await declare(user)
    await waitFor(() => { expect(within(form()).getByLabelText('Au')).toHaveAccessibleDescription('La date de fin doit suivre la date de début.') })
    expect(within(form()).getByLabelText('Motif (facultatif)')).toHaveAccessibleDescription('Le motif fait 200 caractères au plus.')
    expect(within(form()).getByLabelText('Du')).toHaveValue('2026-12-21') // saisie conservée
  })

  it('AC-66 — 400 DATE_TOO_FAR (« du » ou « au » au-delà d’un an) : le detail sous les deux dates de la période', async () => {
    const tooFar = problem(400, 'DATE_TOO_FAR', 'La période dépasse un an.', '/api/v1/artisans/1/unavailabilities')
    mockApi({ ...routes, [ADD]: json(tooFar, 400) })
    const { user } = renderAt(URL)
    await fillAbsence(user)

    await declare(user)

    await waitFor(() => { expect(within(form()).getByLabelText('Au')).toHaveAccessibleDescription('La période dépasse un an.') })
    expect(within(form()).getByLabelText('Du')).toHaveAccessibleDescription('La période dépasse un an.')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('AC-67 — plus de 20 rendez-vous : le detail (total réel) s’affiche tel quel avec les 20 reçus', async () => {
    const conflicts = Array.from({ length: 20 }, (_, i) => ({ interventionId: 100 + i, reference: `INT-2026-${String(100 + i).padStart(4, '0')}`, scheduledDate: '2026-12-22', slot: 'MORNING' as const }))
    const conflict = { ...unavailabilityConflict('/api/v1/artisans/1/unavailabilities'), detail: '23 rendez-vous tombent dans cette période (20 premiers listés).', conflicts }
    mockApi({ ...routes, [ADD]: json(conflict, 409) })
    const { user } = renderAt(URL)
    await fillAbsence(user)

    await declare(user)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('23 rendez-vous tombent dans cette période (20 premiers listés).')
    expect(within(alert).getAllByRole('link')).toHaveLength(20)
  })

  it('AC-67 — 409 UNAVAILABILITY_CONFLICT : detail, rendez-vous en lien (référence, date, créneau), saisie conservée, aucun « Forcer »', async () => {
    const conflict = unavailabilityConflict('/api/v1/artisans/1/unavailabilities')
    const api = mockApi({ ...routes, [ADD]: json(conflict, 409) })
    const { user, router } = renderAt(URL)
    await fillAbsence(user)

    await declare(user)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(conflict.detail)
    const items = within(within(alert).getByRole('list', { name: 'Rendez-vous en conflit' })).getAllByRole('listitem')
    expect(items.map((item) => item.textContent)).toEqual(['INT-2026-0005 · 22/12/2026 matin'])
    expect(alert).toHaveTextContent('Rien n’a été enregistré : déplanifiez ou replanifiez d’abord ces rendez-vous, puis recommencez.')
    expect(within(form()).getByLabelText('Du')).toHaveValue('2026-12-21')
    expect(within(form()).getByLabelText('Motif (facultatif)')).toHaveValue('Congés')
    expect(screen.queryByRole('button', { name: /forcer|ignorer|outre|quand même/i })).not.toBeInTheDocument()
    expect(api.to(ADD)).toHaveLength(1)

    await user.click(within(alert).getByRole('link', { name: 'INT-2026-0005' }))
    await waitFor(() => { expect(router.state.location.pathname).toBe('/interventions/5') })
  })
})

describe('Disponibilités : limite d’absences', () => {
  it('AC-66 — 409 UNAVAILABILITY_LIMIT_REACHED : libellé et detail de l’API, saisie conservée, une seule requête', async () => {
    const detail = 'L’artisan a déjà 50 indisponibilités en cours ou à venir.'
    const api = mockApi({ ...routes, [ADD]: json(problem(409, 'UNAVAILABILITY_LIMIT_REACHED', detail, '/api/v1/artisans/1/unavailabilities'), 409) })
    const { user } = renderAt(URL)
    await fillAbsence(user)

    await declare(user)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(PROBLEM_CODE_LABELS.UNAVAILABILITY_LIMIT_REACHED)
    expect(alert).toHaveTextContent(detail)
    expect(within(form()).getByLabelText('Du')).toHaveValue('2026-12-21')
    expect(within(form()).getByLabelText('Au')).toHaveValue('2027-01-01')
    expect(within(form()).getByLabelText('Motif (facultatif)')).toHaveValue('Congés')
    expect(api.to(ADD)).toHaveLength(1)
  })
})

describe('Disponibilités : accès', () => {
  it('AC-69 — côté magasin : retour vers la fiche de l’artisan, nommée par E16', async () => {
    mockApi(routes)
    renderAt(URL)

    expect(await screen.findByRole('link', { name: '← Atelier Martin' })).toHaveAttribute('href', '/artisans/1')
    expect(document.title).toBe('Disponibilités · Atelier Martin · PosePilot')
  })

  it('AC-69 — 404 : l’écran « introuvable » (detail de l’API), aucune donnée ni titre', async () => {
    const notFound = problem(404, 'NOT_FOUND', 'Artisan introuvable.', '/api/v1/artisans/9/availability')
    mockApi({ 'GET /api/v1/artisans/9/availability': json(notFound, 404), 'GET /api/v1/artisans/9': json(notFound, 404) })
    renderAt('/artisans/9/availability')

    expect(await screen.findByRole('alert')).toHaveTextContent('Artisan introuvable.')
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })
})
