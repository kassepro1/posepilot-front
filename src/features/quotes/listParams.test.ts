import { describe, expect, it } from 'vitest'
import { readQuoteListParams, writeQuoteListParams } from './listParams'

describe('paramètres d’URL de la liste des devis (liste blanche)', () => {
  it('AC-57 — status (QuoteStatus, EXPIRED compris) et page gardés', () => {
    expect(readQuoteListParams(new URLSearchParams({ status: 'EXPIRED', page: '2' }))).toEqual({ status: 'EXPIRED', page: 2 })
    expect(readQuoteListParams(new URLSearchParams({ status: 'DRAFT' })).status).toBe('DRAFT')
  })

  it('AC-57 — toute autre valeur est écartée', () => {
    expect(readQuoteListParams(new URLSearchParams({ status: 'expired', page: '-1' }))).toEqual({ status: undefined, page: 0 })
    expect(readQuoteListParams(new URLSearchParams({ status: '<script>', page: '1 OR 1=1' }))).toEqual({ status: undefined, page: 0 })
  })

  it('AC-57 — seuls les paramètres utiles s’écrivent dans l’URL', () => {
    expect(writeQuoteListParams({ status: 'SENT', page: 0 }).toString()).toBe('status=SENT')
    expect(writeQuoteListParams({ page: 3 }).toString()).toBe('page=3')
  })
})
