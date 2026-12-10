import { describe, expect, it } from 'vitest'
import { readPlanningParams, shiftWeek, writePlanningParams } from './planningParams'

const read = (query: string) => readPlanningParams(new URLSearchParams(query))

describe('Paramètres d’URL du planning — liste blanche (spec 010)', () => {
  it('AC-77 — weekStart retenu seulement si c’est une vraie date et un lundi ; trade seulement si c’est un métier du contrat', () => {
    expect(read('weekStart=2026-12-07&trade=KITCHEN')).toEqual({ weekStart: '2026-12-07', trade: 'KITCHEN' })
    expect(read('')).toEqual({ weekStart: undefined, trade: undefined })
    for (const weekStart of ['2026-12-08', '2026-02-30', '2026-13-07', '07/12/2026', '2026-12-7', '<script>', '2026-12-07T00:00']) {
      expect(read(`weekStart=${encodeURIComponent(weekStart)}`).weekStart, weekStart).toBeUndefined()
    }
    for (const trade of ['kitchen', 'Cuisine', 'KITCHEN ', '<b>']) {
      expect(read(`trade=${encodeURIComponent(trade)}`).trade, trade).toBeUndefined()
    }
  })

  it('AC-77 — l’URL ne porte que les paramètres posés', () => {
    expect(writePlanningParams({ weekStart: '2026-12-14', trade: 'BATHROOM' }).toString()).toBe('weekStart=2026-12-14&trade=BATHROOM')
    expect(writePlanningParams({}).toString()).toBe('')
  })

  it('AC-77 — semaine précédente et suivante : ± 7 jours sur le paramètre, à travers mois, année et changement d’heure', () => {
    expect(shiftWeek('2026-12-07', 1)).toBe('2026-12-14')
    expect(shiftWeek('2026-12-07', -1)).toBe('2026-11-30')
    expect(shiftWeek('2026-12-28', 1)).toBe('2027-01-04')
    expect(shiftWeek('2027-03-22', 1)).toBe('2027-03-29') // passage à l'heure d'été le 28 mars 2027
    expect(shiftWeek('2026-10-26', -1)).toBe('2026-10-19') // retour à l'heure d'hiver le 25 octobre 2026
  })
})
