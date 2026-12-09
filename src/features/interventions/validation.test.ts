import { describe, expect, it } from 'vitest'
import { oneYearAfter, validateDateRange, validateNewIntervention, validateSchedule } from './validation'

const TODAY = '2026-12-09'
const valid = { scheduledDate: '2026-12-15', slot: 'MORNING', artisanId: '1' } as const

describe('validation locale des interventions (ergonomie, l’API tranche)', () => {
  it('AC-25 — « Du » après « Au » : message sur dateTo ; bornes égales ou absentes acceptées', () => {
    expect(validateDateRange({ dateFrom: '2026-12-20', dateTo: '2026-12-10' }))
      .toBe('La date de fin doit être égale ou postérieure à la date de début.')
    expect(validateDateRange({ dateFrom: '2026-12-10', dateTo: '2026-12-10' })).toBeUndefined()
    expect(validateDateRange({ dateFrom: '2026-12-10' })).toBeUndefined()
    expect(validateDateRange({ dateTo: '2026-12-10' })).toBeUndefined()
  })

  it('AC-27 — planification valide : aucune erreur, aujourd’hui et aujourd’hui + 1 an inclus', () => {
    expect(validateSchedule(valid, TODAY)).toEqual({})
    expect(validateSchedule({ ...valid, scheduledDate: TODAY }, TODAY)).toEqual({})
    expect(validateSchedule({ ...valid, scheduledDate: '2027-12-09' }, TODAY)).toEqual({})
  })

  it('AC-27 — champs manquants, date passée, date à plus d’un an', () => {
    expect(validateSchedule({ scheduledDate: '', slot: '', artisanId: '' }, TODAY)).toEqual({
      scheduledDate: 'La date est obligatoire.',
      slot: 'Le créneau est obligatoire.',
      artisanId: 'L’artisan est obligatoire.',
    })
    expect(validateSchedule({ ...valid, scheduledDate: '2026-12-08' }, TODAY).scheduledDate).toBe('Choisissez aujourd’hui ou une date à venir.')
    expect(validateSchedule({ ...valid, scheduledDate: '2027-12-10' }, TODAY).scheduledDate).toBe('Choisissez une date à un an au plus.')
  })

  it('AC-27 — un an après un 29 février est le 28 février (comme l’API)', () => {
    expect(oneYearAfter('2028-02-29')).toBe('2029-02-28')
    expect(oneYearAfter('2026-12-09')).toBe('2027-12-09')
  })
})

describe('validation locale d’une nouvelle intervention (spec 005)', () => {
  it('AC-45 — client, adresse de 5 à 255 caractères (bords retirés) et métier obligatoires', () => {
    expect(validateNewIntervention({ customerId: 4, address: '12 rue des Lilas', trade: 'KITCHEN' })).toEqual({})
    expect(validateNewIntervention({ customerId: null, address: ' 12 r ', trade: '' })).toEqual({
      customerId: 'Choisissez un client.',
      address: 'L’adresse fait de 5 à 255 caractères.',
      trade: 'Le métier est obligatoire.',
    })
    expect(validateNewIntervention({ customerId: 4, address: '   ', trade: 'KITCHEN' }).address).toBe('L’adresse du chantier est obligatoire.')
    expect(validateNewIntervention({ customerId: 4, address: 'x'.repeat(256), trade: 'KITCHEN' }).address).toBe('L’adresse fait de 5 à 255 caractères.')
  })
})
