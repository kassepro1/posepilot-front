import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { json, mockApi } from '../../../test/api'
import { me, planning, problem, week } from '../../../test/fixtures'
import { renderAt } from '../../../test/render'
import type { Planning } from '../types'

const E40 = 'GET /api/v1/planning'
const table = () => screen.getByRole('table', { name: /^Planning/ })
const bodyRows = () => within(table()).getAllByRole('row').filter((row) => within(row).queryByRole('rowheader'))
const cellTexts = (row: HTMLElement) => within(row).getAllByRole('cell').map((cell) => cell.textContent)

describe('Planning de la semaine (E40)', () => {
  it('AC-77 — une table : une ligne par intervenant dans l’ordre reçu (nom, métiers), 7 jours × matin et après-midi, 14 cellules en texte', async () => {
    const api = mockApi({ [E40]: planning })
    renderAt('/planning')

    expect(await screen.findByRole('heading', { level: 1, name: 'Planning' })).toBeInTheDocument()
    await screen.findByRole('table', { name: /^Planning/ })
    expect(api.to(E40)[0]?.search.toString()).toBe('')
    expect(screen.getByText('Semaine du 7 au 13 décembre 2026')).toBeInTheDocument()
    expect(document.title).toBe('Planning · PosePilot')

    const [days, halves] = within(table()).getAllByRole('row')
    expect(within(days as HTMLElement).getAllByRole('columnheader').map((th) => th.textContent)).toEqual(['Intervenant', 'Lun. 7 déc.', 'Mar. 8 déc.', 'Mer. 9 déc.', 'Jeu. 10 déc.', 'Ven. 11 déc.', 'Sam. 12 déc.', 'Dim. 13 déc.'])
    expect(within(halves as HTMLElement).getAllByRole('columnheader').map((th) => th.textContent)).toEqual(Array.from({ length: 7 }, () => ['Matin', 'Après-midi']).flat())

    const rows = bodyRows()
    expect(rows.map((row) => within(row).getByRole('rowheader').textContent)).toEqual(['Atelier MartinCuisine', 'Bains BernardSalle de bain, Revêtement de sol'])
    for (const row of rows) expect(within(row).getAllByRole('cell')).toHaveLength(14)
    expect(cellTexts(rows[0] as HTMLElement)).toEqual([
      'Occupé INT-2026-0005', 'Libre', 'Réservé par Camille Dupont', 'Libre', 'Libre', 'Libre', 'Libre', 'Libre', 'Libre', 'Libre', 'Absent', 'Absent', 'Absent', 'Absent',
    ])
    expect(cellTexts(rows[1] as HTMLElement).slice(4, 6)).toEqual(['Absent', 'Absent'])
  })

  it('AC-77 — l’ordre des lignes est celui de l’API, même non alphabétique', async () => {
    mockApi({ [E40]: { ...planning, artisans: [...planning.artisans].reverse() } })
    renderAt('/planning')
    await screen.findByRole('table', { name: /^Planning/ })
    expect(bodyRows().map((row) => within(row).getByRole('rowheader').textContent)).toEqual(['Bains BernardSalle de bain, Revêtement de sol', 'Atelier MartinCuisine'])
  })

  it('AC-77 — une légende rappelle les quatre états, en texte', async () => {
    mockApi({ [E40]: planning })
    renderAt('/planning')
    const legend = await screen.findByRole('list', { name: 'Légende' })
    expect(within(legend).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Libre : demi-journée disponible',
      'Réservé : créneau retenu pendant une planification',
      'Occupé : rendez-vous planifié',
      'Absent : hors des disponibilités',
    ])
  })

  it('AC-77 — « Semaine suivante », « Semaine précédente », « Cette semaine » changent weekStart dans l’URL et relancent E40', async () => {
    const api = mockApi({ [E40]: planning })
    const { user, router } = renderAt('/planning')
    await screen.findByRole('table', { name: /^Planning/ })

    await user.click(screen.getByRole('button', { name: 'Semaine suivante' }))
    await waitFor(() => { expect(api.to(E40).at(-1)?.search.toString()).toBe('weekStart=2026-12-14') })
    expect(router.state.location.search).toBe('?weekStart=2026-12-14')

    await user.click(screen.getByRole('button', { name: 'Cette semaine' }))
    await waitFor(() => { expect(router.state.location.search).toBe('') })
    // Le planning reçu dit encore 2026-12-07 : « précédente » part de la semaine affichée.
    await user.click(screen.getByRole('button', { name: 'Semaine précédente' }))
    await waitFor(() => { expect(api.to(E40).at(-1)?.search.toString()).toBe('weekStart=2026-11-30') })
    expect(router.state.location.search).toBe('?weekStart=2026-11-30')
  })

  it('AC-77 — un weekStart hors liste blanche (pas un lundi, faux) n’est pas envoyé', async () => {
    const api = mockApi({ [E40]: planning })
    renderAt('/planning?weekStart=2026-12-08&trade=<b>')
    await screen.findByRole('table', { name: /^Planning/ })
    expect(api.to(E40)[0]?.search.toString()).toBe('')
  })

  it('AC-77 — le filtre « Métier » envoie trade et garde la semaine ; « Tous les métiers » le retire', async () => {
    const api = mockApi({ [E40]: planning })
    const { user, router } = renderAt('/planning?weekStart=2026-12-14')
    await screen.findByRole('table', { name: /^Planning/ })
    expect(api.to(E40)[0]?.search.toString()).toBe('weekStart=2026-12-14')

    await user.selectOptions(screen.getByRole('combobox', { name: 'Métier' }), 'BATHROOM')
    await waitFor(() => { expect(api.to(E40).at(-1)?.search.toString()).toBe('weekStart=2026-12-14&trade=BATHROOM') })
    expect(router.state.location.search).toBe('?weekStart=2026-12-14&trade=BATHROOM')

    await user.selectOptions(screen.getByRole('combobox', { name: 'Métier' }), '')
    await waitFor(() => { expect(api.to(E40).at(-1)?.search.toString()).toBe('weekStart=2026-12-14') })
  })

  it('AC-77 — chargement, puis « Aucun intervenant. »', async () => {
    mockApi({ [E40]: { ...planning, artisans: [] } })
    renderAt('/planning')
    expect(screen.getByRole('status')).toHaveTextContent('Chargement du planning…')
    expect(await screen.findByText('Aucun intervenant.')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('AC-77 — erreur de E40 (semaine hors bornes) : son detail affiché ; la navigation reste possible', async () => {
    const api = mockApi({ [E40]: () => json(problem(400, 'VALIDATION_ERROR', 'La semaine demandée est hors des bornes.', '/api/v1/planning'), 400) })
    const { user } = renderAt('/planning?weekStart=2027-12-27')
    expect(await screen.findByText('La semaine demandée est hors des bornes.')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Semaine précédente' }))
    await waitFor(() => { expect(api.to(E40).at(-1)?.search.toString()).toBe('weekStart=2027-12-20') })
  })
})

describe('Planning — cellules', () => {
  it('AC-78 — BUSY : la référence en lien vers le détail ; HELD : « Réservé par Camille Dupont » ; FREE et OFF : aucun lien', async () => {
    mockApi({ [E40]: planning })
    renderAt('/planning')
    await screen.findByRole('table', { name: /^Planning/ })
    const [martin, bernard] = bodyRows()

    expect(within(martin as HTMLElement).getByRole('link', { name: 'INT-2026-0005' })).toHaveAttribute('href', '/interventions/5')
    expect(within(martin as HTMLElement).getAllByRole('link')).toHaveLength(1)
    expect(within(martin as HTMLElement).getByRole('cell', { name: /mardi 8 décembre, matin/ })).toHaveTextContent('Réservé par Camille Dupont')
    expect(within(bernard as HTMLElement).queryAllByRole('link')).toHaveLength(0)
  })

  it('AC-78 — l’état affiché est state tel que reçu : rien n’est déduit des autres champs', async () => {
    // Réponse contradictoire exprès : un FREE qui porte une intervention, un OFF avec un détenteur, un BUSY sans intervention.
    const odd: Planning = {
      ...planning,
      artisans: [{
        artisan: { id: 1, name: 'Atelier Martin', trades: ['KITCHEN'] },
        slots: week({
          '2026-12-07 MORNING': { state: 'FREE', intervention: { id: 5, reference: 'INT-2026-0005' } },
          '2026-12-07 AFTERNOON': { state: 'OFF', heldBy: 'Camille Dupont' },
          '2026-12-08 MORNING': { state: 'BUSY' },
        }),
      }],
    }
    mockApi({ [E40]: odd })
    renderAt('/planning')
    await screen.findByRole('table', { name: /^Planning/ })
    const [row] = bodyRows()
    expect(cellTexts(row as HTMLElement).slice(0, 3)).toEqual(['Libre', 'Absent', 'Occupé'])
    expect(within(row as HTMLElement).queryAllByRole('link')).toHaveLength(0)
  })

  it('AC-78 — un nom d’intervenant ou de détenteur en HTML s’affiche en texte', async () => {
    const hostile: Planning = {
      ...planning,
      artisans: [{ artisan: { id: 9, name: '<img src=x onerror=alert(1)>', trades: [] }, slots: week({ '2026-12-07 MORNING': { state: 'HELD', heldBy: '<b>Camille</b>' } }) }],
    }
    mockApi({ [E40]: hostile })
    renderAt('/planning')
    expect(await screen.findByRole('rowheader', { name: '<img src=x onerror=alert(1)>' })).toBeInTheDocument()
    expect(screen.getByText('par <b>Camille</b>')).toBeInTheDocument()
    expect(document.querySelector('main img, main b')).toBeNull()
  })
})

describe('Mon planning (intervenant)', () => {
  it('AC-80 — ARTISAN : « Mon planning » affiche la seule ligne renvoyée par E40, sans filtre métier ni identifiant envoyé', async () => {
    const own: Planning = { ...planning, artisans: planning.artisans.slice(0, 1) }
    const api = mockApi({ [E40]: own })
    const { user } = renderAt('/my/planning', { me: me.ARTISAN })

    expect(await screen.findByRole('heading', { level: 1, name: 'Mon planning' })).toBeInTheDocument()
    await screen.findByRole('table', { name: /^Planning/ })
    expect(bodyRows()).toHaveLength(1)
    expect(screen.queryByRole('combobox', { name: 'Métier' })).not.toBeInTheDocument()
    expect(api.to(E40)[0]?.search.toString()).toBe('')

    await user.click(screen.getByRole('button', { name: 'Semaine suivante' }))
    await waitFor(() => { expect(api.to(E40).at(-1)?.search.toString()).toBe('weekStart=2026-12-14') })
  })

  it('AC-78, AC-80 — HELD sans détenteur (heldBy null : toujours le cas pour un ARTISAN, contrat §3.7) : « Réservé », sans nom', async () => {
    const own: Planning = { ...planning, artisans: [{ artisan: { id: 1, name: 'Atelier Martin', trades: ['KITCHEN'] }, slots: week({ '2026-12-08 MORNING': { state: 'HELD', heldBy: null } }) }] }
    mockApi({ [E40]: own })
    renderAt('/my/planning', { me: me.ARTISAN })
    const cell = await screen.findByRole('cell', { name: 'Atelier Martin, mardi 8 décembre, matin : réservé' })
    expect(cell.textContent).toBe('Réservé')
  })

  it('AC-80 — un trade dans l’URL de « Mon planning » n’est pas envoyé', async () => {
    const api = mockApi({ [E40]: planning })
    renderAt('/my/planning?trade=KITCHEN', { me: me.ARTISAN })
    await screen.findByRole('table', { name: /^Planning/ })
    expect(api.to(E40)[0]?.search.toString()).toBe('')
  })
})
