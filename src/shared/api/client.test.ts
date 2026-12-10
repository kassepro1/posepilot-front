import { describe, expect, it, vi } from 'vitest'
import { json, mockApi } from '../../test/api'
import { problem, unavailabilityConflict } from '../../test/fixtures'
import { fakeOidc } from '../../test/oidc'
import { getAccessToken, onSessionEnd } from '../auth/session'
import { ApiError, GENERIC_ERROR, NETWORK_ERROR } from './ApiError'
import { api } from './client'

describe('client d’API', () => {
  it('AC-13 — renvoie le corps JSON d’une réponse 2xx et envoie le corps en JSON', async () => {
    const server = mockApi({ 'POST /api/v1/artisans': json({ id: 7 }, 201) })

    await expect(api.post('/api/v1/artisans', { name: 'A' })).resolves.toEqual({ id: 7 })
    expect(server.to('POST /api/v1/artisans')[0]?.body).toEqual({ name: 'A' })
  })

  it('AC-13 — une réponse problem+json devient une ApiError qui porte status, code, detail et errors', async () => {
    const body = problem(400, 'VALIDATION_ERROR', 'La requête est invalide.', '/api/v1/artisans', [
      { field: 'phone', message: 'Le téléphone doit comporter 10 chiffres.' },
    ])
    mockApi({ 'POST /api/v1/artisans': json(body, 400) })

    const error: unknown = await api.post('/api/v1/artisans', {}).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 400, code: 'VALIDATION_ERROR', detail: 'La requête est invalide.', errors: body.errors })
    expect((error as ApiError).fieldError('phone')).toBe('Le téléphone doit comporter 10 chiffres.')
  })

  it('AC-67 — 409 UNAVAILABILITY_CONFLICT : l’ApiError porte la liste conflicts telle que reçue ; vide ailleurs', async () => {
    const body = unavailabilityConflict('/api/v1/artisans/1/unavailabilities')
    mockApi({ 'POST /api/v1/artisans/1/unavailabilities': json(body, 409), 'POST /api/v1/artisans': json(problem(409, 'SIRET_ALREADY_USED', 'SIRET déjà utilisé.', '/api/v1/artisans'), 409) })

    const conflict: unknown = await api.post('/api/v1/artisans/1/unavailabilities', {}).catch((e: unknown) => e)
    const other: unknown = await api.post('/api/v1/artisans', {}).catch((e: unknown) => e)

    expect(conflict).toMatchObject({ status: 409, code: 'UNAVAILABILITY_CONFLICT', detail: body.detail, conflicts: body.conflicts })
    expect(other).toMatchObject({ code: 'SIRET_ALREADY_USED', conflicts: [] })
  })

  it('AC-13 — une réponse d’erreur qui n’est pas du JSON donne une ApiError au message générique', async () => {
    mockApi({ 'GET /api/v1/artisans': new Response('<html>502 Bad Gateway</html>', { status: 502 }) })

    const error: unknown = await api.get('/api/v1/artisans').catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 502, code: null, detail: GENERIC_ERROR, errors: [] })
  })

  it('AC-13 — une panne réseau donne une ApiError lisible, jamais la trace brute', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))))

    await expect(api.get('/api/v1/artisans')).rejects.toMatchObject({ status: 0, detail: NETWORK_ERROR })
  })

  it('AC-20 — DELETE : une réponse 204 sans corps se résout sans erreur, avec keepalive transmis à fetch', async () => {
    const server = mockApi({ 'DELETE /api/v1/interventions/3/holds/h1': new Response(null, { status: 204 }) })

    await expect(api.delete('/api/v1/interventions/3/holds/h1', { keepalive: true })).resolves.toBeUndefined()
    expect(server.to('DELETE /api/v1/interventions/3/holds/h1')).toHaveLength(1)
    expect(vi.mocked(fetch).mock.calls[0]?.[1]).toMatchObject({ method: 'DELETE', keepalive: true })
  })

  it('AC-35 — chaque appel porte Authorization: Bearer <jeton courant>, renouvellement compris', async () => {
    fakeOidc.loadUser('token-1')
    const server = mockApi({ 'GET /api/v1/artisans': [], 'DELETE /api/v1/interventions/3/holds/h1': new Response(null, { status: 204 }) })

    await api.get('/api/v1/artisans')
    fakeOidc.loadUser('token-2') // renouvellement silencieux
    await api.delete('/api/v1/interventions/3/holds/h1', { keepalive: true })

    expect(server.calls.map((c) => c.authorization)).toEqual(['Bearer token-1', 'Bearer token-2'])
  })

  it('AC-36 — un 401 ferme la session une seule fois, sans rejouer l’appel', async () => {
    fakeOidc.loadUser('expired')
    const lost = vi.fn()
    onSessionEnd({ clearData: vi.fn(), toLogin: lost })
    const server = mockApi({ 'GET /api/v1/artisans': json(problem(401, 'UNAUTHENTICATED', 'Authentification requise.', '/api/v1/artisans'), 401) })

    const errors = await Promise.all([api.get('/api/v1/artisans').catch((e: unknown) => e), api.get('/api/v1/artisans').catch((e: unknown) => e)])

    expect(errors[0]).toMatchObject({ status: 401 })
    expect(server.calls).toHaveLength(2) // deux appels partis, aucun rejoué
    expect(lost).toHaveBeenCalledTimes(1) // verrou anti-rafale
    expect(getAccessToken()).toBeNull()
  })

  it('AC-36 — un 401 sans session ouverte (page /login) ne redirige pas : pas de boucle', async () => {
    fakeOidc.unloadUser()
    const lost = vi.fn()
    onSessionEnd({ clearData: vi.fn(), toLogin: lost })
    mockApi({ 'GET /api/v1/me': json(problem(401, 'UNAUTHENTICATED', 'Authentification requise.', '/api/v1/me'), 401) })

    await expect(api.get('/api/v1/me')).rejects.toMatchObject({ status: 401 })
    expect(lost).not.toHaveBeenCalled()
  })

  it('AC-36 — le renouvellement silencieux qui échoue ferme la session comme un 401', () => {
    fakeOidc.loadUser('token-1')
    const lost = vi.fn()
    onSessionEnd({ clearData: vi.fn(), toLogin: lost })

    fakeOidc.failSilentRenew()

    expect(lost).toHaveBeenCalledTimes(1)
    expect(getAccessToken()).toBeNull()
  })
})
