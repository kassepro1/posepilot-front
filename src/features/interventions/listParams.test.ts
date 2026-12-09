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
})
