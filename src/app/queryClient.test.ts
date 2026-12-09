import { describe, expect, it } from 'vitest'
import { ApiError } from '../shared/api/ApiError'
import { problem } from '../test/fixtures'
import { createQueryClient } from './queryClient'

describe('Relances de TanStack Query', () => {
  it('AC-81 — aucune réponse 4xx (429 compris) n’est retentée ; une panne réseau, deux fois au plus', () => {
    const retry = createQueryClient().getDefaultOptions().queries?.retry
    if (typeof retry !== 'function') throw new Error('retry doit être une fonction')
    const rateLimited = new ApiError(429, problem(429, 'RATE_LIMITED', 'Trop de requêtes.', '/api/v1/interventions'))

    expect(retry(0, rateLimited)).toBe(false)
    for (const status of [400, 401, 403, 404, 409]) expect(retry(0, new ApiError(status))).toBe(false)
    expect(retry(0, new ApiError(0))).toBe(true)
    expect(retry(2, new ApiError(0))).toBe(false)
    expect(createQueryClient().getDefaultOptions().mutations?.retry ?? 0).toBe(0)
  })
})
