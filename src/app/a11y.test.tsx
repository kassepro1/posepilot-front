import { cleanup, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { mockApi } from '../test/api'
import { artisan, customer, draftQuote, page, planning, quoteSummary, summary, toSchedule } from '../test/fixtures'
import { renderAt } from '../test/render'

const controls = () => [...document.querySelectorAll('input, select')]

describe('Accessibilité des champs', () => {
  it('AC-33 — chaque champ de la liste, des artisans et de la planification a un nom accessible', async () => {
    mockApi({
      'GET /api/v1/interventions': page([summary]),
      'GET /api/v1/artisans': [artisan],
      'GET /api/v1/interventions/3': toSchedule,
    })
    renderAt('/interventions')
    await screen.findByText('INT-2026-0003')
    expect(controls()).toHaveLength(5)
    for (const control of controls()) expect(control).toHaveAccessibleName()
    cleanup()

    renderAt('/artisans')
    await screen.findByRole('cell', { name: 'Atelier Martin' })
    for (const control of controls()) expect(control).toHaveAccessibleName()
    cleanup()

    const { user } = renderAt('/interventions/3')
    await user.click(await screen.findByRole('button', { name: 'Planifier' }))
    expect(controls()).toHaveLength(3)
    for (const control of controls()) expect(control).toHaveAccessibleName()
  })

  it('AC-44, AC-45 — chaque champ des écrans clients, fiche en modification et nouvelle intervention a un nom accessible', async () => {
    mockApi({ 'GET /api/v1/customers': page([customer]), 'GET /api/v1/customers/4': customer, 'GET /api/v1/interventions': page([]) })
    renderAt('/customers')
    await screen.findByRole('link', { name: 'Mme Durand' })
    expect(controls()).toHaveLength(5)
    for (const control of controls()) expect(control).toHaveAccessibleName()
    cleanup()

    const card = renderAt('/customers/4')
    await card.user.click(await screen.findByRole('button', { name: 'Modifier' }))
    expect(controls()).toHaveLength(4)
    for (const control of controls()) expect(control).toHaveAccessibleName()
    cleanup()

    const { user } = renderAt('/interventions/new')
    await screen.findByRole('option', { name: /Mme Durand/ })
    await user.click(screen.getByRole('button', { name: 'Nouveau client' }))
    expect(controls()).toHaveLength(8)
    for (const control of controls()) expect(control).toHaveAccessibleName()
  })

  it('AC-57, AC-58 — chaque champ de la liste des devis, du brouillon et du nouveau devis a un nom accessible', async () => {
    mockApi({ 'GET /api/v1/quotes': page([quoteSummary]), 'GET /api/v1/quotes/7': draftQuote, 'GET /api/v1/interventions/3': toSchedule })
    renderAt('/quotes')
    await screen.findByRole('link', { name: 'DEV-2026-0007' })
    expect(controls()).toHaveLength(1)
    for (const control of controls()) expect(control).toHaveAccessibleName()
    cleanup()

    renderAt('/quotes/7')
    await screen.findByLabelText('Désignation, ligne 1')
    expect(controls()).toHaveLength(16)
    for (const control of controls()) expect(control).toHaveAccessibleName()
    cleanup()

    renderAt('/interventions/3/quotes/new')
    await screen.findByLabelText('Désignation, ligne 1')
    expect(controls()).toHaveLength(4)
    for (const control of controls()) expect(control).toHaveAccessibleName()
  })
})

describe('Accessibilité du planning (spec 010)', () => {
  it('AC-79 — une vraie table : th de colonne pour les jours et les demi-journées, th de ligne pour l’intervenant, scope posé', async () => {
    mockApi({ 'GET /api/v1/planning': planning })
    renderAt('/planning')
    const table = await screen.findByRole('table', { name: 'Planning, semaine du 7 au 13 décembre 2026' })

    const [days, halves] = within(table).getAllByRole('row')
    const dayHeaders = within(days as HTMLElement).getAllByRole('columnheader')
    expect(dayHeaders[0]).toHaveAttribute('scope', 'col')
    for (const th of dayHeaders.slice(1)) {
      expect(th).toHaveAttribute('scope', 'colgroup')
      expect(th).toHaveAttribute('colspan', '2')
    }
    for (const th of within(halves as HTMLElement).getAllByRole('columnheader')) expect(th).toHaveAttribute('scope', 'col')
    const rowHeaders = within(table).getAllByRole('rowheader')
    expect(rowHeaders).toHaveLength(2)
    for (const th of rowHeaders) {
      expect(th.tagName).toBe('TH')
      expect(th).toHaveAttribute('scope', 'row')
    }
  })

  it('AC-79 — chaque cellule a un nom accessible complet : intervenant, jour, demi-journée, état (et référence ou détenteur)', async () => {
    mockApi({ 'GET /api/v1/planning': planning })
    renderAt('/planning')
    await screen.findByRole('table', { name: /^Planning/ })

    expect(screen.getByRole('cell', { name: 'Atelier Martin, lundi 7 décembre, matin : occupé, INT-2026-0005' })).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: 'Atelier Martin, lundi 7 décembre, après-midi : libre' })).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: 'Atelier Martin, mardi 8 décembre, matin : réservé par Camille Dupont' })).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: 'Bains Bernard, mercredi 9 décembre, après-midi : absent' })).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: 'Bains Bernard, dimanche 13 décembre, après-midi : absent' })).toBeInTheDocument()
    for (const cell of screen.getAllByRole('cell')) expect(cell).toHaveAccessibleName()
  })

  it('AC-79 — au clavier : navigation de semaine, filtre et liens des cellules se parcourent dans l’ordre ; la table défile seule sur mobile', async () => {
    mockApi({ 'GET /api/v1/planning': planning })
    const { user } = renderAt('/planning')
    const table = await screen.findByRole('table', { name: /^Planning/ })
    for (const control of controls()) expect(control).toHaveAccessibleName()

    screen.getByRole('button', { name: 'Semaine précédente' }).focus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Cette semaine' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Semaine suivante' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('combobox', { name: 'Métier' })).toHaveFocus()
    await user.tab()
    expect(within(table).getByRole('link', { name: 'INT-2026-0005' })).toHaveFocus()
    // Défilement horizontal confié au conteneur de la table (overflow-x: auto de TableContainer, comme la liste des interventions).
    expect(table.parentElement).toHaveClass('MuiTableContainer-root')
  })
})
