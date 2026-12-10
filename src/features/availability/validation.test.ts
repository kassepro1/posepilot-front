import { describe, expect, it } from 'vitest'
import { toUnavailabilityRequest, validateUnavailability } from './validation'

const TODAY = '2026-12-09'
const valid = { dateFrom: '2026-12-21', dateTo: '2027-01-01', slot: '', reason: 'Congés' } as const

describe('Indisponibilité : validation locale (formats de E34, contrat §3.5)', () => {
  it('AC-66 — une saisie valide ne donne aucune erreur ; aujourd’hui, un seul jour et aujourd’hui + 1 an sont admis', () => {
    expect(validateUnavailability(valid, TODAY)).toEqual({})
    expect(validateUnavailability({ ...valid, dateFrom: TODAY, dateTo: TODAY }, TODAY)).toEqual({})
    expect(validateUnavailability({ ...valid, dateFrom: '2027-12-09', dateTo: '2027-12-09' }, TODAY)).toEqual({})
    expect(validateUnavailability({ ...valid, reason: '' }, TODAY)).toEqual({})
    expect(validateUnavailability({ ...valid, reason: 'x'.repeat(200) }, TODAY)).toEqual({})
  })

  it('AC-66 — « du » vide ou passé ; « au » vide', () => {
    expect(validateUnavailability({ ...valid, dateFrom: '' }, TODAY)).toEqual({ dateFrom: 'La date de début est obligatoire.' })
    expect(validateUnavailability({ ...valid, dateFrom: '2026-12-08' }, TODAY)).toEqual({ dateFrom: 'Choisissez aujourd’hui ou une date à venir.' })
    expect(validateUnavailability({ ...valid, dateTo: '' }, TODAY)).toEqual({ dateTo: 'La date de fin est obligatoire.' })
  })

  it('AC-66 — « au » avant « du » : message sous « au »', () => {
    expect(validateUnavailability({ ...valid, dateFrom: '2026-12-21', dateTo: '2026-12-20' }, TODAY)).toEqual({
      dateTo: 'La date de fin doit être égale ou postérieure à la date de début.',
    })
  })

  it('AC-66 — période au-delà d’un an : sous le champ qui dépasse', () => {
    expect(validateUnavailability({ ...valid, dateTo: '2027-12-10' }, TODAY)).toEqual({ dateTo: 'Choisissez une date à un an au plus.' })
    expect(validateUnavailability({ ...valid, dateFrom: '2027-12-10', dateTo: '2027-12-11' }, TODAY)).toEqual({
      dateFrom: 'Choisissez une date à un an au plus.',
      dateTo: 'Choisissez une date à un an au plus.',
    })
  })

  it('AC-66 — motif de plus de 200 caractères (espaces des bords retirés)', () => {
    expect(validateUnavailability({ ...valid, reason: 'x'.repeat(201) }, TODAY)).toEqual({ reason: 'Le motif fait 200 caractères au plus.' })
    expect(validateUnavailability({ ...valid, reason: `  ${'x'.repeat(200)}  ` }, TODAY)).toEqual({})
  })

  it('AC-66 — corps de E34 : slot null pour les journées entières, motif vide → null, motif sans espaces des bords', () => {
    expect(toUnavailabilityRequest(valid)).toEqual({ dateFrom: '2026-12-21', dateTo: '2027-01-01', slot: null, reason: 'Congés' })
    expect(toUnavailabilityRequest({ ...valid, slot: 'AFTERNOON', reason: '   ' })).toEqual({ dateFrom: '2026-12-21', dateTo: '2027-01-01', slot: 'AFTERNOON', reason: null })
    expect(toUnavailabilityRequest({ ...valid, reason: ' Formation ' }).reason).toBe('Formation')
  })
})
