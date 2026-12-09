import { describe, expect, it } from 'vitest'
import { readListParams, writeListParams } from './listParams'

describe('paramètres d’URL de la liste (liste blanche)', () => {
  it('AC-02 — garde les filtres valides', () => {
    expect(readListParams(new URLSearchParams('status=DONE&artisanId=4&page=2'))).toEqual({
      status: 'DONE',
      artisanId: '4',
      page: 2,
    })
  })

  it('AC-02 — écarte toute valeur hors de la liste blanche du contrat', () => {
    const search = new URLSearchParams({ status: '<script>', artisanId: '1 OR 1=1', page: '-3' })
    expect(readListParams(search)).toEqual({ status: undefined, artisanId: undefined, page: 0 })
  })

  it('AC-02 — n’écrit dans l’URL que les paramètres utiles', () => {
    expect(writeListParams({ status: 'SCHEDULED', page: 0 }).toString()).toBe('status=SCHEDULED')
  })

  it('AC-23 — q : espaces des bords retirés, gardé de 1 à 100 caractères, écarté sinon', () => {
    expect(readListParams(new URLSearchParams({ q: '  Durand ' })).q).toBe('Durand')
    expect(readListParams(new URLSearchParams({ q: 'x'.repeat(100) })).q).toBe('x'.repeat(100))
    expect(readListParams(new URLSearchParams({ q: 'x'.repeat(101) })).q).toBeUndefined()
    expect(readListParams(new URLSearchParams({ q: '   ' })).q).toBeUndefined()
  })

  it('AC-24 — dateFrom et dateTo : seules les dates réelles au format YYYY-MM-DD sont gardées', () => {
    expect(readListParams(new URLSearchParams('dateFrom=2026-12-01&dateTo=2026-12-31'))).toMatchObject({ dateFrom: '2026-12-01', dateTo: '2026-12-31' })
    for (const bad of ['abc', '2026-02-31', '2026-1-5', '2026-13-01', '2026-12-01T00:00']) {
      expect(readListParams(new URLSearchParams({ dateFrom: bad, dateTo: bad }))).toMatchObject({ dateFrom: undefined, dateTo: undefined })
    }
    expect(readListParams(new URLSearchParams('dateFrom=2028-02-29')).dateFrom).toBe('2028-02-29')
  })

  it('AC-23, AC-24 — q et les dates s’écrivent dans l’URL', () => {
    expect(writeListParams({ q: 'Durand', dateFrom: '2026-12-01', dateTo: '2026-12-31', page: 0 }).toString())
      .toBe('q=Durand&dateFrom=2026-12-01&dateTo=2026-12-31')
  })
})

describe('paramètres d’URL de la liste : client et tri (spec 005)', () => {
  it('AC-47 — customerId : identifiant entier positif gardé, toute autre valeur écartée ; écrit dans l’URL', () => {
    expect(readListParams(new URLSearchParams('customerId=4')).customerId).toBe('4')
    for (const bad of ['0', '-4', 'abc', '4 OR 1=1', '<script>']) {
      expect(readListParams(new URLSearchParams({ customerId: bad })).customerId, bad).toBeUndefined()
    }
    expect(writeListParams({ customerId: '4', page: 0 }).toString()).toBe('customerId=4')
  })
})
