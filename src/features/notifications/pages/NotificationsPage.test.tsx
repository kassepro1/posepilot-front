import { cleanup, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { json, mockApi, sequence } from '../../../test/api'
import { artisanProfile, detail, me, notification, page, problem, quoteDetail } from '../../../test/fixtures'
import { renderAt } from '../../../test/render'
import type { Notification } from '../types'

const LIST = 'GET /api/v1/notifications'
const UNREAD = 'GET /api/v1/notifications/unread-count'
const READ = 'POST /api/v1/notifications/31/read'
const noContent = () => new Response(null, { status: 204 })

/** Notification lue, plus ancienne, sans devis (lien vers l'intervention). */
const scheduled: Notification = {
  id: 30, type: 'INTERVENTION_SCHEDULED', message: 'Rendez-vous fixé le 15/12/2026 au matin pour INT-2026-0003.',
  interventionId: 3, quoteId: null, artisanId: null, createdAt: '2026-12-08T16:40:00Z', read: true,
}
/** Notification sans aucun lien. */
const orphan: Notification = { ...notification, interventionId: null, quoteId: null, artisanId: null }

const cells = (row: HTMLElement | undefined) => within(row as HTMLElement).getAllByRole('cell').map((cell) => cell.textContent)

describe('Notifications — liste (E36)', () => {
  it('AC-72 — table message, date, état ; l’ordre reçu de l’API est gardé (plus récentes d’abord) ; non lue marquée en texte', async () => {
    const api = mockApi({ [LIST]: page([notification, scheduled]) })
    renderAt('/notifications')

    const [header, first, second] = await screen.findAllByRole('row')
    expect(screen.getByRole('heading', { level: 1, name: 'Notifications' })).toBeInTheDocument()
    expect(within(header as HTMLElement).getAllByRole('columnheader').map((c) => c.textContent)).toEqual(['Notification', 'Reçue le', 'État'])
    expect(cells(first)).toEqual(['Le devis DEV-2026-0007 (INT-2026-0003) a été accepté.', '09/12/2026 11:12', 'Non lue'])
    expect(cells(second)).toEqual(['Rendez-vous fixé le 15/12/2026 au matin pour INT-2026-0003.', '08/12/2026 17:40', 'Lue'])
    expect(within(first as HTMLElement).getByText('Non lue')).toHaveClass('MuiChip-label')
    expect(api.to(LIST)[0]?.search.toString()).toBe('page=0')
    expect(document.title).toBe('Notifications · PosePilot')
  })

  it('AC-72 — « Non lues seulement » envoie unreadOnly=true, l’écrit dans l’URL et revient à la page 0 ; décochée, le retire', async () => {
    const api = mockApi({ [LIST]: page([notification], { totalPages: 3, totalElements: 41 }) })
    const { user, router } = renderAt('/notifications?page=2')
    await screen.findByText(notification.message)
    expect(api.to(LIST)[0]?.search.toString()).toBe('page=2')

    await user.click(screen.getByRole('checkbox', { name: 'Non lues seulement' }))
    await waitFor(() => { expect(api.to(LIST).at(-1)?.search.toString()).toBe('page=0&unreadOnly=true') })
    expect(router.state.location.search).toBe('?unreadOnly=true')
    expect(screen.getByRole('checkbox', { name: 'Non lues seulement' })).toBeChecked()

    await user.click(screen.getByRole('checkbox', { name: 'Non lues seulement' }))
    await waitFor(() => { expect(api.to(LIST).at(-1)?.search.toString()).toBe('page=0') })
    expect(router.state.location.search).toBe('')
  })

  it('AC-72 — un unreadOnly hors liste blanche dans l’URL n’est pas envoyé', async () => {
    const api = mockApi({ [LIST]: page([notification]) })
    renderAt('/notifications?unreadOnly=<script>&page=x')
    await screen.findByText(notification.message)
    expect(api.to(LIST)[0]?.search.toString()).toBe('page=0')
    expect(screen.getByRole('checkbox', { name: 'Non lues seulement' })).not.toBeChecked()
  })

  it('AC-72 — pagination : page suivante demandée à l’API, filtre gardé', async () => {
    const api = mockApi({ [LIST]: page([notification], { totalPages: 3, totalElements: 41 }) })
    const { user } = renderAt('/notifications?unreadOnly=true')
    expect(await screen.findByText('41 notifications · page 1 sur 3')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Page 2' }))
    await waitFor(() => { expect(api.to(LIST).at(-1)?.search.toString()).toBe('page=1&unreadOnly=true') })
  })

  it('AC-72 — chargement, puis vide : « Aucune notification. », pas de table', async () => {
    mockApi({ [LIST]: page([]) })
    renderAt('/notifications')
    expect(screen.getByRole('status')).toHaveTextContent('Chargement des notifications…')
    expect(await screen.findByText('Aucune notification.')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('AC-72 — vide avec le filtre : un message propre au filtre', async () => {
    mockApi({ [LIST]: page([]) })
    renderAt('/notifications?unreadOnly=true')
    expect(await screen.findByText('Aucune notification non lue.')).toBeInTheDocument()
  })

  it('AC-72 — une erreur de E36 affiche le detail de l’API', async () => {
    mockApi({ [LIST]: json(problem(500, 'INTERNAL_ERROR', 'Une erreur interne est survenue.', '/api/v1/notifications'), 500) })
    renderAt('/notifications')
    expect(await screen.findByRole('alert')).toHaveTextContent('Une erreur interne est survenue.')
  })

  it('AC-72 — chaque rôle ouvre le même écran (l’API ne lui renvoie que les siennes) ; aucun identifiant envoyé', async () => {
    for (const role of ['ADMIN', 'ARTISAN', 'CUSTOMER'] as const) {
      const api = mockApi({ [LIST]: page([notification]) })
      renderAt('/notifications', { me: me[role] })
      expect(await screen.findByText(notification.message)).toBeInTheDocument()
      expect(api.to(LIST)[0]?.search.toString()).toBe('page=0')
      cleanup()
    }
  })
})

describe('Notifications — lire, aller voir (E38)', () => {
  it('AC-73 — ouvrir une non lue avec quoteId : un POST de lecture, la pastille redemandée, puis le devis', async () => {
    const api = mockApi({ [LIST]: page([notification]), [READ]: noContent, 'GET /api/v1/quotes/7': quoteDetail })
    const { user, router } = renderAt('/notifications')
    const link = await screen.findByRole('link', { name: notification.message })
    expect(link).toHaveAttribute('href', '/quotes/7')
    await waitFor(() => { expect(api.to(UNREAD)).toHaveLength(1) })

    await user.click(link)

    await waitFor(() => { expect(router.state.location.pathname).toBe('/quotes/7') })
    await waitFor(() => { expect(api.to(UNREAD)).toHaveLength(2) })
    expect(api.to(READ)).toHaveLength(1)
    expect(api.to(READ)[0]?.body).toBeUndefined()
    expect(await screen.findByRole('heading', { level: 1, name: 'DEV-2026-0007' })).toBeInTheDocument()
  })

  it('AC-73 — sans quoteId : l’intervention', async () => {
    const api = mockApi({
      [LIST]: page([{ ...notification, quoteId: null }]),
      [READ]: noContent,
      'GET /api/v1/interventions/3': detail,
    })
    const { user, router } = renderAt('/notifications')
    await user.click(await screen.findByRole('link', { name: notification.message }))
    await waitFor(() => { expect(router.state.location.pathname).toBe('/interventions/3') })
    expect(api.to(READ)).toHaveLength(1)
  })

  it('AC-73 — artisanId seul : la fiche (E16)', async () => {
    const api = mockApi({
      [LIST]: page([{ ...notification, type: 'ARTISAN_ONBOARDING_SUBMITTED', message: 'Dossier de Atelier Martin à contrôler.', quoteId: null, interventionId: null, artisanId: 1 }]),
      'POST /api/v1/notifications/31/read': noContent,
      'GET /api/v1/artisans/1': artisanProfile,
    })
    const { user, router } = renderAt('/notifications')
    await user.click(await screen.findByRole('link', { name: 'Dossier de Atelier Martin à contrôler.' }))
    await waitFor(() => { expect(router.state.location.pathname).toBe('/artisans/1') })
    expect(api.to(READ)).toHaveLength(1)
  })

  it('AC-73 — une notification déjà lue s’ouvre sans requête de lecture', async () => {
    const api = mockApi({ [LIST]: page([scheduled]), 'GET /api/v1/interventions/3': detail })
    const { user, router } = renderAt('/notifications')
    await user.click(await screen.findByRole('link', { name: scheduled.message }))
    await waitFor(() => { expect(router.state.location.pathname).toBe('/interventions/3') })
    expect(api.calls.filter((c) => c.method === 'POST')).toHaveLength(0)
  })

  it('AC-73 — sans aucun lien : « marquer comme lue » sur place, un seul POST même au double clic, puis la liste relue la dit lue', async () => {
    let release: () => void = () => undefined
    const held = new Promise<void>((resolve) => { release = resolve })
    const api = mockApi({
      [LIST]: sequence(page([orphan]), page([{ ...orphan, read: true }])),
      [READ]: async () => { await held; return noContent() },
    })
    const { user, router } = renderAt('/notifications', { clickThroughDisabled: true })
    const button = await screen.findByRole('button', { name: orphan.message })

    await user.click(button)
    expect(button).toBeDisabled()
    await user.click(button)
    release()

    await waitFor(() => { expect(cells(screen.getAllByRole('row')[1])).toEqual([orphan.message, '09/12/2026 11:12', 'Lue']) })
    expect(api.to(READ)).toHaveLength(1)
    expect(router.state.location.pathname).toBe('/notifications')
    expect(api.to(LIST)).toHaveLength(2)
    // Lue et sans lien : plus rien à ouvrir.
    expect(screen.queryByRole('button', { name: orphan.message })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: orphan.message })).not.toBeInTheDocument()
  })

  it('AC-73, AC-81 — un refus de E38 (429) s’affiche par son detail, sans relance', async () => {
    const api = mockApi({
      [LIST]: page([orphan]),
      [READ]: json(problem(429, 'RATE_LIMITED', 'Trop de requêtes, réessayez dans un instant.', '/api/v1/notifications/31/read'), 429),
    })
    const { user } = renderAt('/notifications')
    await user.click(await screen.findByRole('button', { name: orphan.message }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Trop de requêtes, réessayez dans un instant.')
    expect(api.to(READ)).toHaveLength(1)
  })
})

describe('Notifications — robustesse et sécurité', () => {
  it('AC-74 — un message contenant du HTML s’affiche comme du texte, aucun élément injecté', async () => {
    const message = '<img src=x onerror="alert(1)"><b>Devis</b> <a href="javascript:alert(2)">accepté</a>'
    mockApi({ [LIST]: page([{ ...notification, message }]) })
    renderAt('/notifications')
    expect(await screen.findByRole('link', { name: message })).toHaveTextContent(message)
    expect(document.querySelector('main img, main b')).toBeNull()
    expect(screen.queryByRole('link', { name: 'accepté' })).not.toBeInTheDocument()
  })

  it('AC-74 — un type inconnu du front s’affiche normalement, avec son message et son lien', async () => {
    mockApi({ [LIST]: page([{ ...notification, type: 'SOMETHING_ADDED_LATER', message: 'Un événement ajouté plus tard.' }]) })
    renderAt('/notifications')
    expect(await screen.findByRole('link', { name: 'Un événement ajouté plus tard.' })).toHaveAttribute('href', '/quotes/7')
    expect(screen.getByText('Non lue')).toBeInTheDocument()
  })

  it('AC-74 — test de source : aucun code de la feature ne lit le `type` d’une notification (pas de liste fermée)', () => {
    const sources = import.meta.glob(['/src/features/notifications/**/*.{ts,tsx}', '!/src/features/notifications/**/*.test.{ts,tsx}', '!/src/features/notifications/types.ts'], { query: '?raw', import: 'default', eager: true })
    expect(Object.keys(sources).length).toBeGreaterThanOrEqual(6)
    for (const [file, source] of Object.entries(sources)) expect(source, file).not.toMatch(/\.type\b|\{\s*type\b|\btype\s*[!=]==|QUOTE_|INTERVENTION_|ARTISAN_ONBOARDING/)
  })
})
