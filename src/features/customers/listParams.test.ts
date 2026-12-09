import { describe, expect, it } from 'vitest'
import { readCustomerListParams, writeCustomerListParams } from './listParams'

describe('paramètres d’URL de la liste des clients (liste blanche)', () => {
  it('AC-43 — q (1 à 100 caractères, bords retirés) et page (entier ≥ 0) gardés', () => {
    expect(readCustomerListParams(new URLSearchParams({ q: '  Durand ', page: '2' }))).toEqual({ q: 'Durand', page: 2 })
    expect(readCustomerListParams(new URLSearchParams({ q: 'x'.repeat(100) })).q).toBe('x'.repeat(100))
  })

  it('AC-43 — toute autre valeur est écartée', () => {
    expect(readCustomerListParams(new URLSearchParams({ q: 'x'.repeat(101), page: '-1' }))).toEqual({ q: undefined, page: 0 })
    expect(readCustomerListParams(new URLSearchParams({ q: '   ', page: '1 OR 1=1' }))).toEqual({ q: undefined, page: 0 })
  })

  it('AC-43 — seuls les paramètres utiles s’écrivent dans l’URL', () => {
    expect(writeCustomerListParams({ q: 'Durand', page: 0 }).toString()).toBe('q=Durand')
    expect(writeCustomerListParams({ page: 3 }).toString()).toBe('page=3')
  })
})
