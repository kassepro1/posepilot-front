import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { json, mockApi, sequence } from '../../../test/api'
import { artisan, detail, problem, toSchedule } from '../../../test/fixtures'
import { renderAt } from '../../../test/render'

const DETAIL = 'GET /api/v1/interventions/3'
const TRANSITIONS = 'POST /api/v1/interventions/3/transitions'
const SCHEDULE = 'POST /api/v1/interventions/3/schedule'
const AVAILABLE = 'GET /api/v1/interventions/3/available-artisans'

const actionButtons = () => within(screen.getByRole('group', { name: 'Actions sur l’intervention' })).getAllByRole('button')

async function openScheduleForm() {
  const view = renderAt('/interventions/3')
  await view.user.click(await screen.findByRole('button', { name: 'Planifier' }))
  return view
}

describe('Détail d’une intervention', () => {
  it('AC-05 — montre les informations et l’historique dans l’ordre reçu', async () => {
    const history = [
      { from: 'TO_SCHEDULE', to: 'SCHEDULED', at: '2026-12-02T14:05:00Z' },
      { from: 'SCHEDULED', to: 'TO_SCHEDULE', at: '2026-12-03T08:00:00Z' },
      { from: 'TO_SCHEDULE', to: 'SCHEDULED', at: '2026-12-04T10:30:00Z' },
    ] as const
    mockApi({ [DETAIL]: { ...detail, history } })
    renderAt('/interventions/3')

    expect(await screen.findByRole('heading', { level: 1, name: 'INT-2026-0003' })).toBeInTheDocument()
    expect(screen.getByText('Mme Durand')).toBeInTheDocument()
    expect(screen.getByText('12 rue des Lilas, 69003 Lyon')).toBeInTheDocument()
    expect(screen.getByText('15/12/2026')).toBeInTheDocument()
    expect(screen.getByText('Atelier Martin')).toBeInTheDocument()

    const rows = within(screen.getByRole('region', { name: 'Historique' })).getAllByRole('row').slice(1)
    expect(rows.map((row) => row.textContent)).toEqual([
      '02/12/2026 15:05À planifierPlanifiée',
      '03/12/2026 09:00PlanifiéeÀ planifier',
      '04/12/2026 11:30À planifierPlanifiée',
    ])
  })

  it('AC-05 — un 404 affiche le detail de l’erreur', async () => {
    mockApi({ 'GET /api/v1/interventions/999': json(problem(404, 'NOT_FOUND', 'Intervention 999 introuvable.', '/api/v1/interventions/999'), 404) })
    renderAt('/interventions/999')

    expect(await screen.findByRole('alert')).toHaveTextContent('Intervention 999 introuvable.')
  })

  it('AC-06 — exactement une action par transition autorisée, dans l’ordre de l’API', async () => {
    mockApi({ [DETAIL]: detail })
    renderAt('/interventions/3')
    await screen.findByRole('heading', { level: 1 })

    expect(actionButtons().map((b) => b.textContent)).toEqual(['Démarrer', 'Déplanifier', 'Annuler l’intervention'])
  })

  it('AC-06 — aucune action quand allowedTransitions est vide', async () => {
    mockApi({ [DETAIL]: { ...detail, status: 'DONE', allowedTransitions: [] } })
    renderAt('/interventions/3')
    await screen.findByRole('heading', { level: 1 })

    expect(screen.queryByRole('group', { name: 'Actions sur l’intervention' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('AC-07 — un clic envoie {"to": …} puis recharge le détail', async () => {
    const api = mockApi({
      [DETAIL]: sequence(detail, { ...detail, status: 'IN_PROGRESS', allowedTransitions: ['DONE', 'CANCELLED'] }),
      [TRANSITIONS]: { ...detail, status: 'IN_PROGRESS', allowedTransitions: ['DONE', 'CANCELLED'] },
    })
    const { user } = renderAt('/interventions/3')

    await user.click(await screen.findByRole('button', { name: 'Démarrer' }))

    expect(api.to(TRANSITIONS).map((c) => c.body)).toEqual([{ to: 'IN_PROGRESS' }])
    expect(await screen.findByRole('button', { name: 'Terminer' })).toBeInTheDocument()
    expect(api.to(DETAIL)).toHaveLength(2)
  })

  it('AC-07 — un 409 affiche son detail et l’écran reste utilisable', async () => {
    const refusal = problem(409, 'TRANSITION_NOT_ALLOWED', 'Transition de SCHEDULED vers DONE refusée.', '/api/v1/interventions/3/transitions')
    mockApi({ [DETAIL]: detail, [TRANSITIONS]: json(refusal, 409) })
    const { user } = renderAt('/interventions/3')

    await user.click(await screen.findByRole('button', { name: 'Démarrer' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Transition de SCHEDULED vers DONE refusée.')
    for (const button of actionButtons()) expect(button).toBeEnabled()
  })

  it('AC-08 — « Planifier » est l’action dominante et ouvre le formulaire dans la page, sans appeler transitions', async () => {
    const api = mockApi({ [DETAIL]: toSchedule })
    const { user, router } = renderAt('/interventions/3')

    const schedule = await screen.findByRole('button', { name: 'Planifier' })
    expect(schedule).toHaveClass('btn-primary')
    expect(screen.getByRole('button', { name: 'Annuler l’intervention' })).not.toHaveClass('btn-primary')

    await user.click(schedule)

    expect(screen.getByRole('region', { name: 'Planifier l’intervention' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/interventions/3')
    expect(api.to(TRANSITIONS)).toHaveLength(0)
  })

  it('AC-08 — sans SCHEDULED dans allowedTransitions, ni action ni formulaire', async () => {
    mockApi({ [DETAIL]: detail })
    renderAt('/interventions/3')
    await screen.findByRole('heading', { level: 1 })

    expect(screen.queryByRole('button', { name: 'Planifier' })).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Planifier l’intervention' })).not.toBeInTheDocument()
  })

  it('AC-09 — la date déclenche available-artisans, la validation planifie, ferme le formulaire et recharge le détail', async () => {
    const api = mockApi({
      [DETAIL]: sequence(toSchedule, detail),
      [AVAILABLE]: [artisan],
      [SCHEDULE]: detail,
    })
    const { user } = await openScheduleForm()
    expect(api.to(AVAILABLE)).toHaveLength(0)

    await user.type(screen.getByLabelText('Date d’intervention'), '2026-12-15')
    await user.selectOptions(await screen.findByLabelText('Artisan disponible'), 'Atelier Martin')
    await user.click(screen.getByRole('button', { name: 'Confirmer la planification' }))

    expect(api.to(AVAILABLE).at(-1)?.search.get('date')).toBe('2026-12-15')
    expect(api.to(SCHEDULE).map((c) => c.body)).toEqual([{ scheduledDate: '2026-12-15', artisanId: 1 }])
    await waitFor(() => { expect(screen.queryByRole('region', { name: 'Planifier l’intervention' })).not.toBeInTheDocument() })
    expect(screen.getAllByText('Planifiée').length).toBeGreaterThan(0)
    expect(screen.getByText('Atelier Martin')).toBeInTheDocument()
    expect(screen.getByText('15/12/2026')).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Historique' })).getAllByRole('row')).toHaveLength(2)
    expect(screen.getByRole('button', { name: 'Démarrer' })).toHaveClass('btn-primary')
  })

  it('AC-09 — liste vide : « Aucun artisan disponible »', async () => {
    mockApi({ [DETAIL]: toSchedule, [AVAILABLE]: [] })
    const { user } = await openScheduleForm()

    await user.type(screen.getByLabelText('Date d’intervention'), '2026-12-15')

    expect(await screen.findByText(/^Aucun artisan disponible/)).toBeInTheDocument()
    expect(screen.getByLabelText('Artisan disponible')).toBeDisabled()
  })

  it('AC-10 — un 409 de planification s’affiche en alerte ; formulaire ouvert, date et artisan conservés', async () => {
    const refusal = problem(409, 'ARTISAN_UNAVAILABLE', 'L’artisan Atelier Martin a déjà une intervention planifiée le 2026-12-15.', '/api/v1/interventions/3/schedule')
    mockApi({ [DETAIL]: toSchedule, [AVAILABLE]: [artisan], [SCHEDULE]: json(refusal, 409) })
    const { user } = await openScheduleForm()

    await user.type(screen.getByLabelText('Date d’intervention'), '2026-12-15')
    await user.selectOptions(await screen.findByLabelText('Artisan disponible'), 'Atelier Martin')
    await user.click(screen.getByRole('button', { name: 'Confirmer la planification' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(refusal.detail)
    expect(screen.getByRole('region', { name: 'Planifier l’intervention' })).toBeInTheDocument()
    expect(screen.getByLabelText('Date d’intervention')).toHaveValue('2026-12-15')
    expect(screen.getByLabelText('Artisan disponible')).toHaveValue('1')
  })

  it('AC-10 — un 400 (date passée) s’affiche aussi en alerte, saisie conservée', async () => {
    const refusal = problem(400, 'DATE_IN_PAST', 'La date 2026-12-01 est déjà passée.', '/api/v1/interventions/3/schedule')
    mockApi({ [DETAIL]: toSchedule, [AVAILABLE]: [artisan], [SCHEDULE]: json(refusal, 400) })
    const { user } = await openScheduleForm()

    await user.type(screen.getByLabelText('Date d’intervention'), '2026-12-15')
    await user.selectOptions(await screen.findByLabelText('Artisan disponible'), 'Atelier Martin')
    await user.click(screen.getByRole('button', { name: 'Confirmer la planification' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('La date 2026-12-01 est déjà passée.')
    expect(screen.getByLabelText('Date d’intervention')).toHaveValue('2026-12-15')
    expect(screen.getByLabelText('Artisan disponible')).toHaveValue('1')
  })
})
