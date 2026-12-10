import { describe, expect, it } from 'vitest'
import { formatCents, formatDay, formatDayShort, formatPercent, formatWeek } from './format'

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

describe('Indicateurs et semaines (spec 010)', () => {
  it.each([
    [0.75, '75\u00a0%'],
    [0.33, '33\u00a0%'],
    [0, '0\u00a0%'],
    [1, '100\u00a0%'],
    [null, '—'],
  ])('AC-75 — formatPercent(%s) affiche « %s » ; null donne un tiret, jamais « 0 % » ni « NaN »', (rate, expected) => {
    expect(formatPercent(rate)).toBe(expected)
  })

  it.each([
    ['2026-12-07', '2026-12-13', 'du 7 au 13 décembre 2026'],
    ['2026-11-30', '2026-12-06', 'du 30 novembre au 6 décembre 2026'],
    ['2026-12-28', '2027-01-03', 'du 28 décembre 2026 au 3 janvier 2027'],
    ['2027-02-01', '2027-02-07', 'du 1er au 7 février 2027'],
  ])('AC-75 — formatWeek(%s, %s) écrit « %s » (dates reçues, aucun calcul de semaine)', (from, to, expected) => {
    expect(formatWeek(from, to)).toBe(expected)
  })

  it('AC-79 — un jour du planning : « lundi 7 décembre » (nom accessible), « Lun. 7 déc. » (en-tête), sans décalage de fuseau', () => {
    expect(formatDay('2026-12-07')).toBe('lundi 7 décembre')
    expect(formatDayShort('2026-12-07')).toBe('Lun. 7 déc.')
    expect(formatDay('2027-02-01')).toBe('lundi 1er février')
  })
})
