import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { json, mockApi } from '../../../test/api'
import { me, page, problem, quoteSummary } from '../../../test/fixtures'
import { renderAt } from '../../../test/render'
import type { QuoteSummary } from '../types'

const LIST = 'GET /api/v1/quotes'
const draft: QuoteSummary = { ...quoteSummary, id: 8, number: 'DEV-2026-0008', status: 'DRAFT', validUntil: null, totalExclTaxCents: 1990, totalVatCents: 109, totalInclTaxCents: 2099 }

const cells = (row: HTMLElement | undefined) => within(row as HTMLElement).getAllByRole('cell').map((cell) => cell.textContent)

describe('Devis — liste (magasin)', () => {
  it('AC-57 — table numéro, intervention, client, statut (badge libellé), valable jusqu’au, total TTC en euros fr-FR ; le numéro mène au devis', async () => {
    const api = mockApi({ [LIST]: page([quoteSummary, draft]) })
    const { user, router } = renderAt('/quotes')

    const [header, first, second] = await screen.findAllByRole('row')
    expect(screen.getByRole('heading', { level: 1, name: 'Devis' })).toBeInTheDocument()
    expect(within(header as HTMLElement).getAllByRole('columnheader').map((c) => c.textContent)).toEqual(['Numéro', 'Intervention', 'Client', 'Statut', 'Valable jusqu’au', 'Total TTC'])
    expect(cells(first)).toEqual(['DEV-2026-0007', 'INT-2026-0003', 'Mme Durand', 'Envoyé', '08/01/2027', '2\u202f093,35\u00a0€'])
    expect(cells(second)).toEqual(['DEV-2026-0008', 'INT-2026-0003', 'Mme Durand', 'Brouillon', '—', '20,99\u00a0€'])
    expect(within(first as HTMLElement).getByText('Envoyé')).toHaveClass('MuiChip-label')
    expect(api.to(LIST)[0]?.search.toString()).toBe('page=0')

    await user.click(screen.getByRole('link', { name: 'DEV-2026-0007' }))
    expect(router.state.location.pathname).toBe('/quotes/7')
  })

  it('AC-57 — filtre par statut : status envoyé à l’API (EXPIRED compris), dans l’URL, page remise à 0', async () => {
    const api = mockApi({ [LIST]: page([quoteSummary], { totalPages: 3, totalElements: 41 }) })
    const { user, router } = renderAt('/quotes?page=2')
    await screen.findByText('DEV-2026-0007')

    await user.selectOptions(screen.getByLabelText('Statut'), 'Expiré')

    await waitFor(() => { expect(api.to(LIST).at(-1)?.search.toString()).toBe('page=0&status=EXPIRED') })
    expect(router.state.location.search).toBe('?status=EXPIRED')
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Tous les statuts', 'Brouillon', 'Envoyé', 'Accepté', 'Refusé', 'Expiré'])
  })

  it('AC-57 — pagination : page suivante demandée à l’API', async () => {
    const api = mockApi({ [LIST]: page([quoteSummary], { totalPages: 3, totalElements: 41 }) })
    const { user } = renderAt('/quotes')
    expect(await screen.findByText('41 devis · page 1 sur 3')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Page 2' }))
    await waitFor(() => { expect(api.to(LIST).at(-1)?.search.get('page')).toBe('1') })
  })

  it('AC-57 — chargement, puis liste vide : un message, pas de table', async () => {
    mockApi({ [LIST]: page([]) })
    renderAt('/quotes')
    expect(screen.getByRole('status')).toHaveTextContent('Chargement des devis…')
    expect(await screen.findByText('Aucun devis pour le moment. Un devis se crée depuis le détail d’une intervention.')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('AC-57 — filtre sans résultat : un message propre au filtre', async () => {
    mockApi({ [LIST]: page([]) })
    renderAt('/quotes?status=REFUSED')
    expect(await screen.findByText('Aucun devis avec ce statut.')).toBeInTheDocument()
  })

  it('AC-57 — une erreur de la liste affiche le detail de l’API', async () => {
    mockApi({ [LIST]: json(problem(500, 'INTERNAL_ERROR', 'Une erreur interne est survenue.', '/api/v1/quotes'), 500) })
    renderAt('/quotes')
    expect(await screen.findByRole('alert')).toHaveTextContent('Une erreur interne est survenue.')
  })

  it('AC-64 — un nom de client contenant du HTML s’affiche comme du texte', async () => {
    mockApi({ [LIST]: page([{ ...quoteSummary, customerName: '<img src=x onerror="alert(1)">Mme Durand' }]) })
    renderAt('/quotes')
    expect(await screen.findByText('<img src=x onerror="alert(1)">Mme Durand')).toBeInTheDocument()
    expect(document.querySelector('img')).toBeNull()
  })
})

describe('Mes devis (espace client)', () => {
  it('AC-60 — « Mes devis » liste les devis reçus de E25, sans filtre ni colonne client, aucun identifiant envoyé', async () => {
    const api = mockApi({ [LIST]: page([quoteSummary]) })
    const { user, router } = renderAt('/my/quotes', { me: me.CUSTOMER })

    expect(await screen.findByRole('heading', { level: 1, name: 'Mes devis' })).toBeInTheDocument()
    const [header, first] = await screen.findAllByRole('row')
    expect(within(header as HTMLElement).getAllByRole('columnheader').map((c) => c.textContent)).toEqual(['Numéro', 'Intervention', 'Statut', 'Valable jusqu’au', 'Total TTC'])
    expect(cells(first)).toEqual(['DEV-2026-0007', 'INT-2026-0003', 'Envoyé', '08/01/2027', '2\u202f093,35\u00a0€'])
    expect(screen.queryByLabelText('Statut')).not.toBeInTheDocument()
    expect(api.to(LIST)[0]?.search.toString()).toBe('page=0')

    await user.click(screen.getByRole('link', { name: 'DEV-2026-0007' }))
    expect(router.state.location.pathname).toBe('/quotes/7')
  })

  it('AC-60 — aucun devis : message de l’espace client', async () => {
    mockApi({ [LIST]: page([]) })
    renderAt('/my/quotes', { me: me.CUSTOMER })
    expect(await screen.findByText('Aucun devis pour le moment.')).toBeInTheDocument()
  })
})
