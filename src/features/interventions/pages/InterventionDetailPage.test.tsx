import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { json, mockApi, sequence } from '../../../test/api'
import { getAccessToken } from '../../../shared/auth/session'
import { artisan, detail, hold, me, page, problem, toSchedule } from '../../../test/fixtures'
import { renderAt } from '../../../test/render'

const DETAIL = 'GET /api/v1/interventions/3'
const TRANSITIONS = 'POST /api/v1/interventions/3/transitions'
const SCHEDULE = 'POST /api/v1/interventions/3/schedule'
const AVAILABLE = 'GET /api/v1/interventions/3/available-artisans'
const HOLDS = 'POST /api/v1/interventions/3/holds'
const RELEASE = `DELETE /api/v1/interventions/3/holds/${hold.holdId}`
const other = { ...artisan, id: 2, name: 'Cuisines Roux' }
const hold2 = { holdId: '9d1e2f3a-0000-4000-8000-000000000002', expiresAt: '2026-12-09T09:06:00Z' }
const RELEASE2 = `DELETE /api/v1/interventions/3/holds/${hold2.holdId}`

/** Réponses du formulaire de planification : hold posé (201) et libéré (204). */
const formRoutes = {
  [DETAIL]: toSchedule,
  [AVAILABLE]: [artisan, other],
  [HOLDS]: json(hold, 201),
  [RELEASE]: new Response(null, { status: 204 }),
}
const never = () => new Promise<Response>(() => undefined)
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const stale = (instance: string) => json(problem(409, 'STALE_VERSION', 'Version 4 périmée.', instance), 409)

const actionButtons = () => within(screen.getByRole('group', { name: 'Actions sur l’intervention' })).getAllByRole('button')

async function openScheduleForm(options?: { clickThroughDisabled?: boolean }) {
  const view = renderAt('/interventions/3', options)
  await view.user.click(await screen.findByRole('button', { name: 'Planifier' }))
  return view
}

type User = Awaited<ReturnType<typeof openScheduleForm>>['user']

/** Date, créneau puis artisan, comme un utilisateur. */
async function choose(user: User, { date = '2026-12-15', slot = 'Matin', artisanName = 'Atelier Martin' } = {}) {
  if (date) await user.type(screen.getByLabelText('Date d’intervention'), date)
  if (slot) await user.selectOptions(screen.getByLabelText('Créneau'), slot)
  if (artisanName) {
    await screen.findByRole('option', { name: artisanName })
    await user.selectOptions(screen.getByLabelText('Artisan disponible'), artisanName)
  }
}

const confirm = (user: User) => user.click(screen.getByRole('button', { name: 'Confirmer la planification' }))

// « Aujourd'hui » figé (seul Date est simulé : les délais restent réels pour waitFor).
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-09T10:00:00'))
})
afterEach(() => { vi.useRealTimers() })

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
    expect(screen.getByText('15/12/2026 matin')).toBeInTheDocument()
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

  it('AC-07 — un clic envoie {"to": …, "version": …} puis recharge le détail', async () => {
    const api = mockApi({
      [DETAIL]: sequence(detail, { ...detail, status: 'IN_PROGRESS', allowedTransitions: ['DONE', 'CANCELLED'] }),
      [TRANSITIONS]: { ...detail, status: 'IN_PROGRESS', allowedTransitions: ['DONE', 'CANCELLED'] },
    })
    const { user } = renderAt('/interventions/3')

    await user.click(await screen.findByRole('button', { name: 'Démarrer' }))

    expect(api.to(TRANSITIONS).map((c) => c.body)).toEqual([{ to: 'IN_PROGRESS', version: 4 }])
    expect(await screen.findByRole('button', { name: 'Terminer' })).toBeInTheDocument()
    expect(api.to(DETAIL)).toHaveLength(2)
  })

  for (const [label, to] of [['Annuler l’intervention', 'CANCELLED'], ['Déplanifier', 'TO_SCHEDULE']] as const) {
    it(`AC-07 — « ${label} » demande une confirmation dans la page : le premier clic n’appelle pas E3, « Confirmer » l’appelle une fois`, async () => {
      const api = mockApi({ [DETAIL]: detail, [TRANSITIONS]: never })
      const { user } = renderAt('/interventions/3', { clickThroughDisabled: true })

      await user.click(await screen.findByRole('button', { name: label }))
      await pause(20)
      expect(api.to(TRANSITIONS)).toHaveLength(0)
      const confirmation = screen.getByRole('region', { name: new RegExp(`^Confirmer : ${label}`) })

      await user.dblClick(within(confirmation).getByRole('button', { name: 'Confirmer' }))
      await pause(20)

      expect(api.to(TRANSITIONS).map((c) => c.body)).toEqual([{ to, version: 4 }])
    })

    it(`AC-07 — « ${label} » puis « Retour » : aucun appel, la confirmation disparaît`, async () => {
      const api = mockApi({ [DETAIL]: detail })
      const { user } = renderAt('/interventions/3')

      await user.click(await screen.findByRole('button', { name: label }))
      await user.click(screen.getByRole('button', { name: 'Retour' }))
      await pause(20)

      expect(api.to(TRANSITIONS)).toHaveLength(0)
      expect(screen.queryByRole('region', { name: /^Confirmer :/ })).not.toBeInTheDocument()
    })
  }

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
    expect(schedule).toHaveClass('MuiButton-contained')
    expect(screen.getByRole('button', { name: 'Annuler l’intervention' })).not.toHaveClass('MuiButton-contained')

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

  it('AC-09 — date et créneau déclenchent available-artisans, la validation planifie, ferme le formulaire et recharge le détail', async () => {
    const scheduled = { ...detail, version: 5 }
    const api = mockApi({ ...formRoutes, [DETAIL]: sequence(toSchedule, scheduled), [SCHEDULE]: scheduled })
    const { user } = await openScheduleForm()
    expect(api.to(AVAILABLE)).toHaveLength(0)

    await choose(user)
    await confirm(user)

    expect(api.to(AVAILABLE).at(-1)?.search.get('date')).toBe('2026-12-15')
    expect(api.to(SCHEDULE).map((c) => c.body)).toEqual([{ scheduledDate: '2026-12-15', slot: 'MORNING', artisanId: 1, version: 4 }])
    await waitFor(() => { expect(screen.queryByRole('region', { name: 'Planifier l’intervention' })).not.toBeInTheDocument() })
    expect(screen.getAllByText('Planifiée').length).toBeGreaterThan(0)
    expect(screen.getByText('Atelier Martin')).toBeInTheDocument()
    expect(screen.getByText('15/12/2026 matin')).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Historique' })).getAllByRole('row')).toHaveLength(2)
    expect(screen.getByRole('button', { name: 'Démarrer' })).toHaveClass('MuiButton-contained')
  })

  it('AC-09 — liste vide : « Aucun artisan disponible »', async () => {
    mockApi({ ...formRoutes, [AVAILABLE]: [] })
    const { user } = await openScheduleForm()

    await choose(user, { artisanName: '' })

    expect(await screen.findByText(/^Aucun artisan disponible/)).toBeInTheDocument()
    expect(screen.getByLabelText('Artisan disponible')).toBeDisabled()
  })

  it('AC-10 — un 409 de planification s’affiche en alerte ; formulaire ouvert, date et artisan conservés', async () => {
    const refusal = problem(409, 'ARTISAN_UNAVAILABLE', 'L’artisan Atelier Martin a déjà une intervention le 2026-12-15 (matin).', '/api/v1/interventions/3/schedule')
    mockApi({ ...formRoutes, [SCHEDULE]: json(refusal, 409) })
    const { user } = await openScheduleForm()

    await choose(user)
    await confirm(user)

    expect(await screen.findByRole('alert')).toHaveTextContent(refusal.detail)
    expect(screen.getByRole('region', { name: 'Planifier l’intervention' })).toBeInTheDocument()
    expect(screen.getByLabelText('Date d’intervention')).toHaveValue('2026-12-15')
    expect(screen.getByLabelText('Créneau')).toHaveValue('MORNING')
    expect(screen.getByLabelText('Artisan disponible')).toHaveValue('1')
  })

  it('AC-10 — un 400 (date passée) s’affiche aussi en alerte, saisie conservée', async () => {
    const refusal = problem(400, 'DATE_IN_PAST', 'La date 2026-12-01 est déjà passée.', '/api/v1/interventions/3/schedule')
    mockApi({ ...formRoutes, [SCHEDULE]: json(refusal, 400) })
    const { user } = await openScheduleForm()

    await choose(user)
    await confirm(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('La date 2026-12-01 est déjà passée.')
    expect(screen.getByLabelText('Date d’intervention')).toHaveValue('2026-12-15')
    expect(screen.getByLabelText('Artisan disponible')).toHaveValue('1')
  })

  it('AC-15 — le détail montre la date suivie du créneau ; sans date, un tiret sans créneau', async () => {
    mockApi({ [DETAIL]: sequence({ ...detail, slot: 'AFTERNOON' }) })
    renderAt('/interventions/3')
    expect(await screen.findByText('15/12/2026 après-midi')).toBeInTheDocument()
  })

  it('AC-15 — intervention non planifiée : un tiret, sans libellé de créneau', async () => {
    mockApi({ [DETAIL]: toSchedule })
    renderAt('/interventions/3')
    await screen.findByRole('heading', { level: 1 })
    const rendezVous = screen.getByText('Rendez-vous').nextElementSibling
    expect(rendezVous).toHaveTextContent(/^—$/)
  })

  it('AC-16 — date et créneau proposés ; available-artisans part avec date et slot, pas avant ; changer le créneau relance et vide l’artisan', async () => {
    const api = mockApi(formRoutes)
    const { user } = await openScheduleForm()

    expect(within(screen.getByLabelText('Créneau')).getAllByRole('option').map((o) => o.textContent)).toEqual(['Choisir un créneau', 'Matin', 'Après-midi'])
    await user.type(screen.getByLabelText('Date d’intervention'), '2026-12-15')
    await pause(20)
    expect(api.to(AVAILABLE)).toHaveLength(0)

    await choose(user, { date: '' })
    expect(api.to(AVAILABLE).map((c) => c.search.toString())).toEqual(['date=2026-12-15&slot=MORNING'])
    expect(screen.getByLabelText('Artisan disponible')).toHaveValue('1')

    await user.selectOptions(screen.getByLabelText('Créneau'), 'Après-midi')
    expect(screen.getByLabelText('Artisan disponible')).toHaveValue('')
    await waitFor(() => { expect(api.to(AVAILABLE).at(-1)?.search.toString()).toBe('date=2026-12-15&slot=AFTERNOON') })
  })

  it('AC-16 — la planification envoie scheduledDate, slot, artisanId et la version du détail affiché', async () => {
    const api = mockApi({ ...formRoutes, [DETAIL]: { ...toSchedule, version: 7 }, [SCHEDULE]: never })
    const { user } = await openScheduleForm()

    await choose(user, { slot: 'Après-midi', artisanName: 'Cuisines Roux' })
    await confirm(user)

    await waitFor(() => { expect(api.to(SCHEDULE).map((c) => c.body)).toEqual([{ scheduledDate: '2026-12-15', slot: 'AFTERNOON', artisanId: 2, version: 7 }]) })
  })

  it('AC-17 — la transition envoie la version affichée, puis la nouvelle après rechargement', async () => {
    const started = { ...detail, version: 5, status: 'IN_PROGRESS', allowedTransitions: ['DONE', 'CANCELLED'] } as const
    const api = mockApi({ [DETAIL]: sequence(detail, started), [TRANSITIONS]: sequence(started, { ...started, version: 6, status: 'DONE', allowedTransitions: [] }) })
    const { user } = renderAt('/interventions/3')

    await user.click(await screen.findByRole('button', { name: 'Démarrer' }))
    await user.click(await screen.findByRole('button', { name: 'Terminer' }))

    await waitFor(() => { expect(api.to(TRANSITIONS).map((c) => c.body)).toEqual([{ to: 'IN_PROGRESS', version: 4 }, { to: 'DONE', version: 5 }]) })
  })

  it('AC-18 — STALE_VERSION sur une transition : message et « Recharger », sans réessai ; recharger relit le détail et ses actions', async () => {
    const changed = { ...detail, version: 5, status: 'IN_PROGRESS', allowedTransitions: ['DONE', 'CANCELLED'] } as const
    const api = mockApi({ [DETAIL]: sequence(detail, changed), [TRANSITIONS]: stale('/api/v1/interventions/3/transitions') })
    const { user } = renderAt('/interventions/3')

    await user.click(await screen.findByRole('button', { name: 'Démarrer' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('L’intervention a été modifiée entre-temps.')
    expect(alert).not.toHaveTextContent('Version 4 périmée.')
    await pause(50)
    expect(api.to(TRANSITIONS)).toHaveLength(1)
    expect(api.to(DETAIL)).toHaveLength(1)

    await user.click(within(alert).getByRole('button', { name: 'Recharger' }))

    expect(await screen.findByRole('button', { name: 'Terminer' })).toBeInTheDocument()
    expect(api.to(DETAIL)).toHaveLength(2)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(actionButtons().map((b) => b.textContent)).toEqual(['Terminer', 'Annuler l’intervention'])
  })

  it('AC-18 — STALE_VERSION sur la planification : « Recharger » relit le détail et garde date, créneau et artisan', async () => {
    const api = mockApi({ ...formRoutes, [DETAIL]: sequence(toSchedule, { ...toSchedule, version: 5 }), [SCHEDULE]: stale('/api/v1/interventions/3/schedule') })
    const { user } = await openScheduleForm()

    await choose(user)
    await confirm(user)
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('L’intervention a été modifiée entre-temps.')

    await user.click(within(alert).getByRole('button', { name: 'Recharger' }))

    await waitFor(() => { expect(api.to(DETAIL)).toHaveLength(2) })
    expect(screen.queryByText(/modifiée entre-temps/)).not.toBeInTheDocument()
    expect(screen.getByLabelText('Date d’intervention')).toHaveValue('2026-12-15')
    expect(screen.getByLabelText('Créneau')).toHaveValue('MORNING')
    expect(screen.getByLabelText('Artisan disponible')).toHaveValue('1')
    expect(api.to(SCHEDULE)).toHaveLength(1)

    await confirm(user)
    await waitFor(() => { expect(api.to(SCHEDULE).at(-1)?.body).toMatchObject({ version: 5 }) })
  })

  it('AC-19 — date, créneau et artisan choisis : POST holds 300 ms après, puis « réservé jusqu’à » l’heure d’expiresAt', async () => {
    const api = mockApi(formRoutes)
    const { user } = await openScheduleForm()

    await choose(user, { artisanName: '' })
    await pause(400)
    expect(api.to(HOLDS)).toHaveLength(0)

    await choose(user, { date: '', slot: '' })
    expect(api.to(HOLDS)).toHaveLength(0)
    expect(await screen.findByText('Créneau réservé pour vous jusqu’à 10 h 05.')).toBeInTheDocument()
    expect(api.to(HOLDS).map((c) => c.body)).toEqual([{ artisanId: 1, scheduledDate: '2026-12-15', slot: 'MORNING' }])
  })

  it('AC-20 — changer le choix libère l’ancien hold puis en pose un nouveau ; une rafale ne pose qu’un hold, pour le dernier choix', async () => {
    const api = mockApi({ ...formRoutes, [HOLDS]: sequence(json(hold, 201), json(hold2, 201)), [RELEASE2]: new Response(null, { status: 204 }) })
    const { user } = await openScheduleForm()
    await choose(user)
    await screen.findByText(/^Créneau réservé/)

    await user.selectOptions(screen.getByLabelText('Artisan disponible'), 'Cuisines Roux')
    await user.selectOptions(screen.getByLabelText('Artisan disponible'), 'Atelier Martin')
    await user.selectOptions(screen.getByLabelText('Artisan disponible'), 'Cuisines Roux')
    await waitFor(() => { expect(api.to(HOLDS)).toHaveLength(2) })
    await pause(400)

    const holdCalls = api.calls.filter((c) => c.path.includes('/holds')).map((c) => `${c.method} ${c.path}`)
    expect(holdCalls).toEqual([HOLDS, RELEASE, HOLDS])
    expect(api.to(HOLDS).at(-1)?.body).toEqual({ artisanId: 2, scheduledDate: '2026-12-15', slot: 'MORNING' })
  })

  it('AC-20 — « Fermer » avec un hold posé le libère', async () => {
    const api = mockApi(formRoutes)
    const { user } = await openScheduleForm()
    await choose(user)
    await screen.findByText(/^Créneau réservé/)

    await user.click(screen.getByRole('button', { name: 'Fermer' }))

    await waitFor(() => { expect(api.to(RELEASE)).toHaveLength(1) })
  })

  it('AC-20 — quitter la page avec un hold posé le libère', async () => {
    const api = mockApi({ ...formRoutes, 'GET /api/v1/interventions': page([]), 'GET /api/v1/artisans': [] })
    const { user } = await openScheduleForm()
    await choose(user)
    await screen.findByText(/^Créneau réservé/)

    await user.click(screen.getByRole('link', { name: '← Interventions' }))

    await waitFor(() => { expect(api.to(RELEASE)).toHaveLength(1) })
  })

  it('AC-20 — fermer l’onglet (pagehide) avec un hold posé le libère une seule fois, démontage compris', async () => {
    const api = mockApi(formRoutes)
    const { user } = await openScheduleForm()
    await choose(user)
    await screen.findByText(/^Créneau réservé/)

    window.dispatchEvent(new Event('pagehide'))

    await waitFor(() => { expect(api.to(RELEASE)).toHaveLength(1) })
    await user.click(screen.getByRole('button', { name: 'Fermer' }))
    await pause(50)
    expect(api.to(RELEASE)).toHaveLength(1)
  })

  it('AC-20 — après démontage du formulaire, l’écouteur pagehide est retiré', async () => {
    const remove = vi.spyOn(window, 'removeEventListener')
    mockApi(formRoutes)
    const { user } = await openScheduleForm()
    await user.click(screen.getByRole('button', { name: 'Fermer' }))

    expect(remove).toHaveBeenCalledWith('pagehide', expect.any(Function))
    remove.mockRestore()
  })

  it('AC-21 — hold refusé (SLOT_HELD) : detail en alerte, artisan vidé, available-artisans redemandé', async () => {
    const refusal = problem(409, 'SLOT_HELD', 'Ce créneau est en cours de réservation par un autre collaborateur.', '/api/v1/interventions/3/holds')
    const api = mockApi({ ...formRoutes, [HOLDS]: json(refusal, 409) })
    const { user } = await openScheduleForm()
    await choose(user)
    const asked = api.to(AVAILABLE).length

    expect(await screen.findByRole('alert')).toHaveTextContent(refusal.detail)
    expect(screen.getByLabelText('Artisan disponible')).toHaveValue('')
    await waitFor(() => { expect(api.to(AVAILABLE).length).toBeGreaterThan(asked) })
  })

  it('AC-21 — planification refusée (SLOT_HELD) : detail affiché, formulaire ouvert, saisie conservée, available-artisans redemandé', async () => {
    const refusal = problem(409, 'SLOT_HELD', 'Ce créneau est en cours de réservation par un autre collaborateur.', '/api/v1/interventions/3/schedule')
    const api = mockApi({ ...formRoutes, [SCHEDULE]: json(refusal, 409) })
    const { user } = await openScheduleForm()
    await choose(user)
    const asked = api.to(AVAILABLE).length

    await confirm(user)

    expect(await screen.findByRole('alert')).toHaveTextContent(refusal.detail)
    expect(screen.getByRole('region', { name: 'Planifier l’intervention' })).toBeInTheDocument()
    expect(screen.getByLabelText('Créneau')).toHaveValue('MORNING')
    expect(screen.getByLabelText('Artisan disponible')).toHaveValue('1')
    await waitFor(() => { expect(api.to(AVAILABLE).length).toBeGreaterThan(asked) })
  })

  it('AC-70 — planification refusée (OUTSIDE_AVAILABILITY) : detail affiché, saisie conservée, available-artisans redemandé', async () => {
    const refusal = problem(409, 'OUTSIDE_AVAILABILITY', 'Atelier Martin n’est pas disponible le 15/12/2026 matin.', '/api/v1/interventions/3/schedule')
    const api = mockApi({ ...formRoutes, [SCHEDULE]: json(refusal, 409) })
    const { user } = await openScheduleForm()
    await choose(user)
    const asked = api.to(AVAILABLE).length

    await confirm(user)

    expect(await screen.findByRole('alert')).toHaveTextContent(refusal.detail)
    expect(screen.getByRole('region', { name: 'Planifier l’intervention' })).toBeInTheDocument()
    expect(screen.getByLabelText('Date d’intervention')).toHaveValue('2026-12-15')
    expect(screen.getByLabelText('Créneau')).toHaveValue('MORNING')
    expect(screen.getByLabelText('Artisan disponible')).toHaveValue('1')
    await waitFor(() => { expect(api.to(AVAILABLE).length).toBeGreaterThan(asked) })
    expect(api.to(SCHEDULE)).toHaveLength(1)
  })

  it('AC-70 — hold refusé (OUTSIDE_AVAILABILITY) : detail affiché, artisan vidé (aucun hold tenu), available-artisans redemandé', async () => {
    const refusal = problem(409, 'OUTSIDE_AVAILABILITY', 'Atelier Martin n’est pas disponible le 15/12/2026 matin.', '/api/v1/interventions/3/holds')
    const api = mockApi({ ...formRoutes, [HOLDS]: json(refusal, 409) })
    const { user } = await openScheduleForm()
    await choose(user)
    const asked = api.to(AVAILABLE).length

    expect(await screen.findByRole('alert')).toHaveTextContent(refusal.detail)
    expect(screen.getByLabelText('Artisan disponible')).toHaveValue('')
    expect(screen.queryByText(/^Créneau réservé/)).not.toBeInTheDocument()
    await waitFor(() => { expect(api.to(AVAILABLE).length).toBeGreaterThan(asked) })
  })

  it('AC-21 — un hold expiré pendant la saisie n’empêche pas d’envoyer la planification', async () => {
    const expired = { ...hold, expiresAt: '2026-12-09T08:00:00Z' }
    const api = mockApi({ ...formRoutes, [HOLDS]: json(expired, 201), [SCHEDULE]: never })
    const { user } = await openScheduleForm()
    await choose(user)
    await screen.findByText(/^Créneau réservé/)

    await confirm(user)

    await waitFor(() => { expect(api.to(SCHEDULE)).toHaveLength(1) })
  })

  it('AC-22 — planification en cours : bouton désactivé, ni double-clic ni Entrée ne renvoient, actions de statut désactivées', async () => {
    const api = mockApi({ ...formRoutes, [SCHEDULE]: never })
    const { user } = await openScheduleForm({ clickThroughDisabled: true })
    await choose(user)

    await user.dblClick(screen.getByRole('button', { name: 'Confirmer la planification' }))
    await user.type(screen.getByLabelText('Date d’intervention'), '{Enter}')
    await pause(20)

    expect(api.to(SCHEDULE)).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Planification…' })).toBeDisabled()
    for (const button of actionButtons()) expect(button).toBeDisabled()
  })

  it('AC-22 — changement de statut en cours : toutes les actions désactivées, un double-clic n’envoie qu’une requête', async () => {
    const api = mockApi({ [DETAIL]: detail, [TRANSITIONS]: never })
    const { user } = renderAt('/interventions/3', { clickThroughDisabled: true })

    await user.dblClick(await screen.findByRole('button', { name: 'Démarrer' }))
    await user.click(screen.getByRole('button', { name: 'Déplanifier' }))
    await pause(20)

    expect(api.to(TRANSITIONS)).toHaveLength(1)
    for (const button of actionButtons()) expect(button).toBeDisabled()
  })

  it('AC-27 — sans date, créneau ni artisan : un message sous chaque champ, focus sur la date, aucun POST', async () => {
    const api = mockApi(formRoutes)
    const { user } = await openScheduleForm()

    await confirm(user)

    const date = screen.getByLabelText('Date d’intervention')
    expect(date).toHaveAccessibleDescription('La date est obligatoire.')
    expect(date).toHaveAttribute('aria-invalid', 'true')
    expect(date).toHaveFocus()
    expect(screen.getByLabelText('Créneau')).toHaveAccessibleDescription('Le créneau est obligatoire.')
    expect(screen.getByLabelText('Artisan disponible')).toHaveAccessibleDescription('L’artisan est obligatoire.')
    expect(api.to(SCHEDULE)).toHaveLength(0)

    await user.type(date, '2026-12-15')
    expect(date).not.toHaveAccessibleDescription()
  })

  it('AC-27 — date passée ou à plus d’un an : message sous la date et aucun POST', async () => {
    const api = mockApi(formRoutes)
    const { user } = await openScheduleForm()

    await choose(user, { date: '2026-12-08', artisanName: '' })
    await confirm(user)
    expect(screen.getByLabelText('Date d’intervention')).toHaveAccessibleDescription('Choisissez aujourd’hui ou une date à venir.')

    await user.clear(screen.getByLabelText('Date d’intervention'))
    await user.type(screen.getByLabelText('Date d’intervention'), '2027-12-10')
    await confirm(user)
    expect(screen.getByLabelText('Date d’intervention')).toHaveAccessibleDescription('Choisissez une date à un an au plus.')
    expect(api.to(SCHEDULE)).toHaveLength(0)
    expect(api.to(AVAILABLE)).toHaveLength(0)
  })

  it('AC-28 — VALIDATION_ERROR de la planification : chaque message sous son champ, avec aria-invalid', async () => {
    const refusal = problem(400, 'VALIDATION_ERROR', 'La requête est invalide.', '/api/v1/interventions/3/schedule', [
      { field: 'slot', message: 'Le créneau est inconnu.' },
    ])
    mockApi({ ...formRoutes, [SCHEDULE]: json(refusal, 400) })
    const { user } = await openScheduleForm()
    await choose(user)

    await confirm(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('La requête est invalide.')
    expect(screen.getByLabelText('Créneau')).toHaveAccessibleDescription('Le créneau est inconnu.')
    expect(screen.getByLabelText('Créneau')).toHaveAttribute('aria-invalid', 'true')
  })

  it('AC-28 — DATE_IN_PAST ou DATE_TOO_FAR renvoyé par l’API : son detail sous le champ date, même si le front l’a jugée valide', async () => {
    const refusal = problem(400, 'DATE_TOO_FAR', 'La date 2026-12-15 est à plus d’un an.', '/api/v1/interventions/3/schedule')
    mockApi({ ...formRoutes, [SCHEDULE]: json(refusal, 400) })
    const { user } = await openScheduleForm()
    await choose(user)

    await confirm(user)

    await waitFor(() => { expect(screen.getByLabelText('Date d’intervention')).toHaveAccessibleDescription(refusal.detail) })
    expect(screen.getByLabelText('Date d’intervention')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('region', { name: 'Planifier l’intervention' })).toBeInTheDocument()
  })

  it('AC-37 — un 403 FORBIDDEN affiche le detail de l’API ; la session reste ouverte, rien n’est rejoué', async () => {
    const refusal = problem(403, 'FORBIDDEN', 'Accès refusé.', '/api/v1/interventions/3/transitions')
    const api = mockApi({ [DETAIL]: detail, [TRANSITIONS]: json(refusal, 403) })
    const { router, user } = renderAt('/interventions/3')

    await user.click(await screen.findByRole('button', { name: 'Démarrer' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Accès refusé.')
    expect(api.to(TRANSITIONS)).toHaveLength(1)
    expect(router.state.location.pathname).toBe('/interventions/3')
    expect(getAccessToken()).toBe('test-token')
    expect(screen.getByRole('link', { name: 'Se déconnecter' })).toBeInTheDocument()
  })

  it('AC-37 — un 403 sur la lecture du détail s’affiche dans le bloc d’erreur habituel', async () => {
    mockApi({ [DETAIL]: json(problem(403, 'FORBIDDEN', 'Accès refusé.', '/api/v1/interventions/3'), 403) })
    renderAt('/interventions/3', { me: me.CUSTOMER })

    expect(await screen.findByRole('alert')).toHaveTextContent('Accès refusé.')
    expect(getAccessToken()).toBe('test-token')
  })

  it('AC-39 — allowedTransitions ["IN_PROGRESS"] (intervenant) : seul « Démarrer », ni annulation, ni déplanification, ni planification', async () => {
    mockApi({ [DETAIL]: { ...detail, allowedTransitions: ['IN_PROGRESS'] } })
    renderAt('/interventions/3', { me: me.ARTISAN })
    await screen.findByRole('heading', { level: 1 })

    expect(actionButtons().map((b) => b.textContent)).toEqual(['Démarrer'])
    expect(screen.queryByRole('region', { name: 'Planifier l’intervention' })).not.toBeInTheDocument()
  })

  it('AC-39 — le rôle ne change rien : un ADMIN avec allowedTransitions [] n’a aucune action', async () => {
    mockApi({ [DETAIL]: { ...detail, allowedTransitions: [] } })
    renderAt('/interventions/3', { me: me.ADMIN })
    await screen.findByRole('heading', { level: 1 })

    expect(screen.queryByRole('group', { name: 'Actions sur l’intervention' })).not.toBeInTheDocument()
  })

  it('AC-39 — aucun test de rôle dans le code des features : seules les listes de l’API comptent', () => {
    const sources = import.meta.glob(['/src/features/**/*.{ts,tsx}', '!/src/features/**/*.test.{ts,tsx}'], { query: '?raw', import: 'default', eager: true })
    expect(Object.keys(sources).length).toBeGreaterThan(10)
    for (const [file, source] of Object.entries(sources)) {
      expect(source, file).not.toMatch(/'(ADMIN|STORE|ARTISAN|CUSTOMER)'|\broles\b|useMe\b|getAccessToken|jwt-decode/)
    }
  })

  it('AC-42 — SLOT_HELD nommant le détenteur : le detail s’affiche tel quel, saisie conservée', async () => {
    const refusal = problem(409, 'SLOT_HELD', 'Ce créneau est réservé par Camille Dupont jusqu’à 10:05.', '/api/v1/interventions/3/schedule')
    mockApi({ ...formRoutes, [SCHEDULE]: json(refusal, 409) })
    const { user } = await openScheduleForm()
    await choose(user)

    await confirm(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('Ce créneau est réservé par Camille Dupont jusqu’à 10:05.')
    expect(screen.getByLabelText('Date d’intervention')).toHaveValue('2026-12-15')
    expect(screen.getByLabelText('Créneau')).toHaveValue('MORNING')
    expect(screen.getByLabelText('Artisan disponible')).toHaveValue('1')
  })

  it('AC-42 — hold posé (heldBy : moi) : « Créneau réservé pour vous jusqu’à … », jeton joint au hold et à sa libération', async () => {
    const api = mockApi(formRoutes)
    const { user } = await openScheduleForm()
    await choose(user)

    expect(await screen.findByText('Créneau réservé pour vous jusqu’à 10 h 05.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Fermer' }))
    await waitFor(() => { expect(api.to(RELEASE)).toHaveLength(1) })
    expect([...api.to(HOLDS), ...api.to(RELEASE)].map((c) => c.authorization)).toEqual(['Bearer test-token', 'Bearer test-token'])
  })

  it('AC-47 — navigation avec « Clients » (magasin) : le nom du client mène à sa fiche', async () => {
    mockApi({ [DETAIL]: detail })
    const { user, router } = renderAt('/interventions/3', { me: me.STORE })

    await user.click(await screen.findByRole('link', { name: 'Mme Durand' }))
    expect(router.state.location.pathname).toBe('/customers/4')
  })

  it.each([['ARTISAN', me.ARTISAN], ['CUSTOMER', me.CUSTOMER]] as const)('AC-47 — navigation sans « Clients » (%s) : le nom du client est du texte', async (_, account) => {
    mockApi({ [DETAIL]: { ...detail, allowedTransitions: [] } })
    renderAt('/interventions/3', { me: account })

    expect(await screen.findByText('Mme Durand', { selector: 'dd' })).toBeInTheDocument()
    await screen.findByText(account.name, { selector: '[data-testid="user-name"]' })
    expect(screen.queryByRole('link', { name: 'Mme Durand' })).not.toBeInTheDocument()
  })

  it('AC-62 — bloc « Devis » : le numéro mène au devis, son statut en badge avec libellé', async () => {
    mockApi({ [DETAIL]: detail })
    const { user, router } = renderAt('/interventions/3')

    const block = within(await screen.findByRole('region', { name: 'Devis' }))
    expect(block.getByText('Accepté')).toHaveClass('MuiChip-label')
    await user.click(block.getByRole('link', { name: 'DEV-2026-0007' }))
    expect(router.state.location.pathname).toBe('/quotes/7')
  })

  it('AC-62 — sans devis : « Aucun devis » ; le client voit le bloc sans bouton', async () => {
    mockApi({ [DETAIL]: { ...detail, quote: null, allowedTransitions: [] } })
    renderAt('/interventions/3', { me: me.CUSTOMER })
    const block = within(await screen.findByRole('region', { name: 'Devis' }))
    expect(block.getByText('Aucun devis')).toBeInTheDocument()
    expect(block.queryByRole('link')).not.toBeInTheDocument()
    expect(within(screen.getByRole('main')).queryAllByRole('button')).toEqual([])
  })

  it('AC-62 — schedulable false alors que SCHEDULED est permis : ni « Planifier » ni formulaire, et une mention neutre (le front ne devine pas le motif)', async () => {
    const api = mockApi({ [DETAIL]: { ...toSchedule, schedulable: false, quote: { id: 9, number: 'DEV-2026-0009', status: 'SENT' } } })
    renderAt('/interventions/3')
    await screen.findByRole('heading', { level: 1 })

    expect(screen.queryByRole('button', { name: 'Planifier' })).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Planifier l’intervention' })).not.toBeInTheDocument()
    expect(actionButtons().map((b) => b.textContent)).toEqual(['Annuler l’intervention'])
    expect(screen.getByText('Planification indisponible pour le moment.')).toBeInTheDocument()
    expect(screen.queryByText(/devis accepté/)).not.toBeInTheDocument()
    expect(api.to(AVAILABLE)).toHaveLength(0)
  })

  it('AC-62 — le bloc « Devis » ne déduit aucun motif de `schedulable` (le motif n’est pas dans la réponse de l’API)', () => {
    const sources = import.meta.glob('/src/features/interventions/**/*.tsx', { query: '?raw', import: 'default', eager: true })
    for (const [file, source] of Object.entries(sources)) {
      if (file.endsWith('.test.tsx')) continue
      expect(source, file).not.toMatch(/devis accepté/)
    }
  })

  it('AC-62 — schedulable true : « Planifier » proposé, sans motif d’indisponibilité', async () => {
    mockApi({ [DETAIL]: toSchedule })
    renderAt('/interventions/3')
    expect(await screen.findByRole('button', { name: 'Planifier' })).toBeInTheDocument()
    expect(screen.queryByText(/Planification indisponible/)).not.toBeInTheDocument()
  })

  it('AC-62 — 409 QUOTE_NOT_ACCEPTED à la planification malgré tout : le detail s’affiche, saisie conservée', async () => {
    const refusal = problem(409, 'QUOTE_NOT_ACCEPTED', 'L’intervention INT-2026-0003 n’a pas de devis accepté.', '/api/v1/interventions/3/schedule')
    mockApi({ ...formRoutes, [SCHEDULE]: json(refusal, 409) })
    const { user } = await openScheduleForm()
    await choose(user)
    await confirm(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('L’intervention INT-2026-0003 n’a pas de devis accepté.')
    expect(screen.getByLabelText('Date d’intervention')).toHaveValue('2026-12-15')
  })

  it('AC-62 — 409 QUOTE_NOT_ACCEPTED à la pose du hold : le detail s’affiche', async () => {
    const refusal = problem(409, 'QUOTE_NOT_ACCEPTED', 'L’intervention INT-2026-0003 n’a pas de devis accepté.', '/api/v1/interventions/3/holds')
    mockApi({ ...formRoutes, [HOLDS]: json(refusal, 409) })
    const { user } = await openScheduleForm()
    await choose(user)
    expect(await screen.findByRole('alert')).toHaveTextContent('L’intervention INT-2026-0003 n’a pas de devis accepté.')
  })

  it('AC-62 — aucun composant ne compare lui-même le statut du devis : seul `schedulable` décide', () => {
    const sources = import.meta.glob(['/src/**/*.{ts,tsx}', '!/src/**/*.test.{ts,tsx}', '!/src/test/**', '!/src/shared/ui/labels.ts', '!/src/shared/api/types.ts'], { query: '?raw', import: 'default', eager: true })
    for (const [file, source] of Object.entries(sources)) {
      expect(source, file).not.toMatch(/'(DRAFT|SENT|ACCEPTED|REFUSED|EXPIRED)'|quote\??\.status\s*[!=]==|status\s*[!=]==\s*'/)
    }
  })

  it('AC-63 — navigation avec « Devis » (magasin) : « Créer un devis » mène au formulaire de l’intervention', async () => {
    mockApi({ [DETAIL]: { ...toSchedule, schedulable: false, quote: null } })
    const { user, router } = renderAt('/interventions/3')
    await user.click(await screen.findByRole('link', { name: 'Créer un devis' }))
    expect(router.state.location.pathname).toBe('/interventions/3/quotes/new')
  })

  it.each([['ARTISAN', me.ARTISAN], ['CUSTOMER', me.CUSTOMER]] as const)('AC-63 — navigation sans « Devis » (%s) : pas de « Créer un devis »', async (_, account) => {
    mockApi({ [DETAIL]: { ...detail, allowedTransitions: [] } })
    renderAt('/interventions/3', { me: account })
    await screen.findByText(account.name, { selector: '[data-testid="user-name"]' })
    await screen.findByRole('region', { name: 'Devis' })
    expect(screen.queryByRole('link', { name: 'Créer un devis' })).not.toBeInTheDocument()
  })

  it('AC-62 — navigation sans entrée de devis (intervenant) : le numéro du devis est du texte, sans lien vers un écran qui lui répondrait 403', async () => {
    mockApi({ [DETAIL]: { ...detail, allowedTransitions: ['IN_PROGRESS'] } })
    renderAt('/interventions/3', { me: me.ARTISAN })
    const block = within(await screen.findByRole('region', { name: 'Devis' }))
    expect(block.getByText('DEV-2026-0007')).toBeInTheDocument()
    expect(block.queryByRole('link')).not.toBeInTheDocument()
  })

  it('AC-62 — espace client (« Mes devis ») : le numéro mène au devis', async () => {
    mockApi({ [DETAIL]: { ...detail, allowedTransitions: [] } })
    renderAt('/interventions/3', { me: me.CUSTOMER })
    const block = within(await screen.findByRole('region', { name: 'Devis' }))
    expect(await block.findByRole('link', { name: 'DEV-2026-0007' })).toHaveAttribute('href', '/quotes/7')
  })

  it('AC-63 — sans devis accepté, l’action dominante est « Créer un devis », jamais l’annulation', async () => {
    mockApi({ [DETAIL]: { ...toSchedule, schedulable: false, quote: null } })
    renderAt('/interventions/3')
    expect(await screen.findByRole('link', { name: 'Créer un devis' })).toHaveClass('MuiButton-contained')
    expect(screen.getByRole('button', { name: 'Annuler l’intervention' })).not.toHaveClass('MuiButton-contained')
  })
})
