import { describe, expect, it } from 'vitest'
import { quoteDetail } from '../../test/fixtures'
import { centsToInput, hasLineErrors, lineToInput, MAX_LINES, parseEuros, toLineRequest, validateLines, type LineInput } from './validation'

const line = (patch: Partial<LineInput> = {}): LineInput => ({ description: 'Pose de cuisine', quantity: '1', price: '1200', vatRate: 'VAT_10', ...patch })

describe('Saisie d’un devis en euros, envoyée en centimes (spec 007)', () => {
  it.each([
    ['19,90', 1990],
    ['19,9', 1990],
    ['19.90', 1990],
    ['1 234,50', 123450],
    ['1\u202f234,50', 123450], // espace fine insécable (copiée d'un montant affiché)
    ['1\u00a0234,5', 123450],
    ['  45,99 ', 4599],
    ['0', 0],
    ['0,07', 7], // 0.07 * 100 = 7.000000000000001 en flottant
    ['1,15', 115], // 1.15 * 100 = 114.99999999999999 en flottant
    ['4,35', 435], // 4.35 * 100 = 434.99999999999994 en flottant
    ['100000', 10000000],
    ['007,5', 750],
  ])('AC-58 — parseEuros(« %s ») = %i centimes, par découpage de chaîne (aucun flottant)', (text, cents) => {
    expect(parseEuros(text)).toBe(cents)
  })

  it.each(['', '  ', 'abc', '12,345', '0,30000000000000004', '1,2,3', '12,', ',5', '-5', '1e3', '+3', '12 €'])('AC-58 — parseEuros(« %s ») refuse une saisie qui n’est pas un montant à 2 décimales au plus', (text) => {
    expect(parseEuros(text)).toBeNull()
  })

  it('AC-58 — 0,1 + 0,2 : en centimes, la somme vaut exactement 0,3 (10 + 20 = 30), là où le flottant donne 0,30000000000000004', () => {
    expect(0.1 + 0.2).not.toBe(0.3) // le piège
    const tenth = parseEuros('0,1')
    const fifth = parseEuros('0,2')
    expect([tenth, fifth, parseEuros('0,3')]).toEqual([10, 20, 30])
    expect((tenth ?? NaN) + (fifth ?? NaN)).toBe(parseEuros('0,3'))
  })

  it('AC-58 — aller-retour centimes → saisie → centimes sans perte (lignes de l’exemple de référence)', () => {
    expect(quoteDetail.lines.map((l) => centsToInput(l.unitPriceExclTaxCents))).toEqual(['45,99', '1200,00', '33,33', '19,90'])
    expect(centsToInput(7)).toBe('0,07')
    expect(centsToInput(0)).toBe('0,00')
    for (const cents of [0, 1, 7, 99, 100, 1990, 4599, 123450, 10000000]) expect(parseEuros(centsToInput(cents))).toBe(cents)
    expect(lineToInput({ description: 'Pose de parquet (m²)', quantity: 12.5, unitPriceExclTaxCents: 4599, vatRate: 'VAT_10', lineExclTaxCents: 57488 })).toEqual({ description: 'Pose de parquet (m²)', quantity: '12,5', price: '45,99', vatRate: 'VAT_10' })
  })

  it('AC-58 — la ligne envoyée porte description, quantity, unitPriceExclTaxCents et vatRate, et aucun total', () => {
    expect(toLineRequest(line({ description: '  Plinthes ', quantity: '12,5', price: '33,33', vatRate: 'VAT_20' }))).toStrictEqual({
      description: 'Plinthes', quantity: 12.5, unitPriceExclTaxCents: 3333, vatRate: 'VAT_20',
    })
  })
})

describe('Validation locale des lignes (spec 007)', () => {
  it('AC-58 — sans ligne : un message, et la liste est invalide', () => {
    const errors = validateLines([])
    expect(errors.lines).toBe('Ajoutez au moins une ligne.')
    expect(hasLineErrors(errors)).toBe(true)
  })

  it('AC-58 — au-delà de 50 lignes : un message', () => {
    expect(MAX_LINES).toBe(50)
    expect(validateLines(Array.from({ length: 50 }, () => line())).lines).toBeUndefined()
    expect(validateLines(Array.from({ length: 51 }, () => line())).lines).toBe('50 lignes au plus.')
  })

  it('AC-58 — une ligne valide n’a aucun message', () => {
    const errors = validateLines([line(), line({ quantity: '9999,99', price: '0' }), line({ quantity: '0,01', price: '100000' })])
    expect(errors).toEqual({ perLine: [{}, {}, {}] })
    expect(hasLineErrors(errors)).toBe(false)
  })

  it.each([
    [{ description: '   ' }, 'description', 'La désignation est obligatoire.'],
    [{ description: 'x'.repeat(201) }, 'description', 'La désignation fait 200 caractères au plus.'],
    [{ quantity: '' }, 'quantity', 'La quantité est obligatoire.'],
    [{ quantity: '0' }, 'quantity', 'La quantité va de 0,01 à 9 999,99.'],
    [{ quantity: '0,00' }, 'quantity', 'La quantité va de 0,01 à 9 999,99.'],
    [{ quantity: '10000' }, 'quantity', 'La quantité va de 0,01 à 9 999,99.'],
    [{ quantity: '1,255' }, 'quantity', 'La quantité a 2 décimales au plus.'],
    [{ quantity: 'deux' }, 'quantity', 'Saisissez une quantité, par exemple 12,5.'],
    [{ price: '' }, 'price', 'Le prix unitaire HT est obligatoire.'],
    [{ price: '-5' }, 'price', 'Le prix ne peut pas être négatif.'],
    [{ price: '19,999' }, 'price', 'Saisissez un prix en euros, 2 décimales au plus (par exemple 19,90).'],
    [{ price: '100000,01' }, 'price', 'Le prix unitaire HT va de 0 à 100 000,00 €.'],
  ] as const)('AC-58 — %o : « %s » refusé avec un message', (patch, field, message) => {
    const errors = validateLines([line(), line(patch)])
    expect(errors.perLine[0]).toEqual({})
    expect(errors.perLine[1]).toEqual({ [field]: message })
    expect(hasLineErrors(errors)).toBe(true)
  })
})
