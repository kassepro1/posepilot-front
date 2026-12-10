import { describe, expect, it } from 'vitest'
import { formatCents } from './format'

// Intl fr-FR : espace fine insécable (U+202F) entre les milliers, espace insécable (U+00A0) avant « € ».
const euros = (text: string) => text.replace(/ (?=\d{3}\b)/g, '\u202f').replace(/ €$/, '\u00a0€')

describe('Montants (spec 007)', () => {
  it.each([
    [209335, '2 093,35 €'],
    [1, '0,01 €'],
    [0, '0,00 €'],
    [5, '0,05 €'],
    [120000, '1 200,00 €'],
    [10000000, '100 000,00 €'],
    [123456789012, '1 234 567 890,12 €'],
  ])('AC-57 — formatCents(%i) affiche « %s » (Intl fr-FR, espaces insécables)', (cents, expected) => {
    expect(formatCents(cents)).toBe(euros(expected))
  })

  it('AC-57 — la conversion d’affichage ne passe pas par un flottant : exacte au centime jusqu’à Number.MAX_SAFE_INTEGER', () => {
    // `cents / 100` donnerait « 90 071 992 547 409,90 € » : le dernier centime serait perdu.
    expect(formatCents(Number.MAX_SAFE_INTEGER)).toBe(euros('90 071 992 547 409,91 €'))
  })
})
