import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { json, mockApi } from '../test/api'
import { me, page, problem, summary } from '../test/fixtures'
import { renderAt } from '../test/render'

const navLinks = () => within(screen.getByRole('navigation', { name: 'Navigation principale' })).queryAllByRole('link').map((l) => l.textContent)

describe('Barre supérieure selon Me.roles', () => {
  it('AC-38, AC-48 — STORE : « Interventions », « Devis » (spec 007), « Clients », « Artisans », le nom et « Se déconnecter »', async () => {
    mockApi({ 'GET /api/v1/interventions': page([summary]) })
    renderAt('/interventions', { me: me.STORE })

    expect(await screen.findByText('Camille Dupont')).toBeInTheDocument()
    expect(navLinks()).toEqual(['Interventions', 'Devis', 'Clients', 'Artisans'])
    expect(screen.getByRole('link', { name: 'Se déconnecter' })).toBeInTheDocument()
  })

  it('AC-38, AC-69 — ARTISAN : « Mes rendez-vous », « Mes disponibilités » (spec 008) et « Mon profil » seulement (spec 006)', async () => {
    mockApi({ 'GET /api/v1/interventions': page([summary]) })
    renderAt('/interventions', { me: me.ARTISAN })

    expect(await screen.findByText('Atelier Martin', { selector: '[data-testid="user-name"]' })).toBeInTheDocument()
    expect(navLinks()).toEqual(['Mes rendez-vous', 'Mes disponibilités', 'Mon profil'])
  })

  it('AC-38 — sans rôle : aucune entrée de données, un message', async () => {
    mockApi({})
    renderAt('/', { me: me.NONE })

    expect(await screen.findByText('Aucun écran n’est encore disponible pour votre compte.')).toBeInTheDocument()
    expect(navLinks()).toEqual([])
    expect(screen.getByRole('link', { name: 'Se déconnecter' })).toBeInTheDocument()
  })

  it('AC-46, AC-48 — CUSTOMER : « Mes interventions » et « Mes devis » (spec 007), et / mène à son espace', async () => {
    mockApi({ 'GET /api/v1/interventions': page([summary]) })
    const { router } = renderAt('/', { me: me.CUSTOMER })

    expect(await screen.findByText('INT-2026-0003')).toBeInTheDocument()
    expect(navLinks()).toEqual(['Mes interventions', 'Mes devis'])
    expect(router.state.location.pathname).toBe('/my/interventions')
  })

  it('AC-38 — STORE arrive sur les interventions depuis /', async () => {
    mockApi({ 'GET /api/v1/interventions': page([summary]) })
    const { router } = renderAt('/', { me: me.STORE })

    expect(await screen.findByText('INT-2026-0003')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/interventions')
  })

  it('AC-38 — une URL hors de la navigation se charge et affiche le refus de l’API (le front ne protège pas)', async () => {
    const server = mockApi({ 'GET /api/v1/artisans': json(problem(403, 'FORBIDDEN', 'Accès refusé.', '/api/v1/artisans'), 403) })
    renderAt('/artisans', { me: me.ARTISAN })

    expect(await screen.findByText('Accès refusé.')).toBeInTheDocument()
    expect(server.to('GET /api/v1/artisans')).toHaveLength(1)
    expect(navLinks()).toEqual(['Mes rendez-vous', 'Mes disponibilités', 'Mon profil'])
  })
})
