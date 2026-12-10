import { cleanup, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { mockApi } from '../test/api'
import { renderAt } from '../test/render'

// Tout identifiant numérique d'URL passe par POSITIVE_ID avant le premier appel à l'API.
const routes = ['/interventions/:id', '/quotes/:id', '/interventions/:id/quotes/new', '/customers/:id', '/artisans/:id', '/artisans/:id/availability']
const invalid = ['abc', '0', '-1', '3abc', '1e3', '01', ' 3', '9'.repeat(19), '3%2F..%2Fme']

describe('Identifiants de route', () => {
  for (const route of routes) {
    it(`AC-02 — ${route} avec un identifiant invalide : « Page introuvable », aucun appel à l’API de l’écran`, async () => {
      for (const id of invalid) {
        const server = mockApi({})
        renderAt(route.replace(':id', id))
        expect(await screen.findByRole('heading', { level: 1, name: 'Page introuvable' })).toBeInTheDocument()
        expect(server.calls.filter((c) => !['/api/v1/me', '/api/v1/notifications/unread-count'].includes(c.path))).toEqual([])
        cleanup()
      }
    })
  }
})
