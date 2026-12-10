// Saisie d'un devis : conversion euros ↔ centimes et validation locale (ergonomie seulement, formats de
// E27 et E28, contrat §3.4). L'API reste l'autorité et calcule seule tous les montants (§7.2).
import type { VatRate } from '../../shared/api/types'
import type { QuoteLine, QuoteLineRequest } from './types'

export const MAX_LINES = 50
const MAX_DESCRIPTION = 200
const MAX_PRICE_CENTS = 10_000_000

/** Ligne telle que saisie : quantité et prix restent du texte jusqu'à l'envoi. */
export interface LineInput {
  description: string
  quantity: string
  /** Prix unitaire HT en euros (« 19,90 »). */
  price: string
  vatRate: VatRate
}

export type LineErrors = Partial<Record<'description' | 'quantity' | 'price', string>>

export interface LinesErrors {
  /** Erreur sur l'ensemble (aucune ligne, trop de lignes). */
  lines?: string
  perLine: LineErrors[]
}

/** Espaces de saisie et de copie d'un montant affiché (normale, insécable, fine insécable). */
const SPACES = /[\s\u00a0\u202f]/g
const DECIMAL = /^(\d+)(?:[.,](\d{1,2}))?$/

/**
 * « 19,90 », « 19.9 », « 1 234,50 » → centimes entiers, par découpage de chaîne : la partie décimale est
 * complétée à deux chiffres et collée à la partie entière (« 19 » + « 90 »). Aucun flottant, aucun arrondi :
 * plus de deux décimales, un signe ou un exposant rendent `null`.
 */
export function parseEuros(text: string): number | null {
  const match = DECIMAL.exec(text.replace(SPACES, ''))
  if (!match) return null
  const [, units = '', decimals = ''] = match
  return Number(`${units}${decimals.padEnd(2, '0')}`)
}

/** Centimes → saisie en euros (`1990` → « 19,90 »), par la même manipulation de chaîne. */
export function centsToInput(cents: number): string {
  const digits = String(cents).padStart(3, '0')
  return `${digits.slice(0, -2)},${digits.slice(-2)}`
}

const QUANTITY = /^(\d+)(?:[.,](\d+))?$/

/** Quantité reçue (`12.5`) → écriture française (« 12,5 »). */
export const formatQuantity = (quantity: number) => String(quantity).replace('.', ',')

/** Ligne reçue de l'API → ligne éditable (le total de ligne n'y entre pas). */
export const lineToInput = (line: QuoteLine): LineInput => ({
  description: line.description,
  quantity: formatQuantity(line.quantity),
  price: centsToInput(line.unitPriceExclTaxCents),
  vatRate: line.vatRate,
})

function quantityError(text: string): string | undefined {
  const value = text.replace(SPACES, '')
  if (!value) return 'La quantité est obligatoire.'
  const match = QUANTITY.exec(value)
  if (!match) return 'Saisissez une quantité, par exemple 12,5.'
  const [, units = '', decimals = ''] = match
  if (decimals.length > 2) return 'La quantité a 2 décimales au plus.'
  // Bornes 0,01 et 9 999,99 lues sur les chiffres, sans calcul.
  if (/^0*$/.test(units + decimals) || units.replace(/^0+/, '').length > 4) return 'La quantité va de 0,01 à 9 999,99.'
  return undefined
}

function priceError(text: string): string | undefined {
  const value = text.replace(SPACES, '')
  if (!value) return 'Le prix unitaire HT est obligatoire.'
  if (value.startsWith('-')) return 'Le prix ne peut pas être négatif.'
  const cents = parseEuros(value)
  if (cents === null) return 'Saisissez un prix en euros, 2 décimales au plus (par exemple 19,90).'
  if (cents > MAX_PRICE_CENTS) return 'Le prix unitaire HT va de 0 à 100 000,00 €.'
  return undefined
}

function lineErrors(line: LineInput): LineErrors {
  const errors: LineErrors = {}
  const description = line.description.trim()
  if (!description) errors.description = 'La désignation est obligatoire.'
  else if (description.length > MAX_DESCRIPTION) errors.description = 'La désignation fait 200 caractères au plus.'
  const quantity = quantityError(line.quantity)
  if (quantity) errors.quantity = quantity
  const price = priceError(line.price)
  if (price) errors.price = price
  return errors
}

export function validateLines(lines: LineInput[]): LinesErrors {
  const errors: LinesErrors = { perLine: lines.map(lineErrors) }
  if (lines.length === 0) errors.lines = 'Ajoutez au moins une ligne.'
  else if (lines.length > MAX_LINES) errors.lines = '50 lignes au plus.'
  return errors
}

export const hasLineErrors = (errors: LinesErrors) =>
  errors.lines !== undefined || errors.perLine.some((line) => Object.keys(line).length > 0)

/** Corps d'une ligne de E27 et E28 (saisie déjà validée) : jamais de total. */
export const toLineRequest = (line: LineInput): QuoteLineRequest => ({
  description: line.description.trim(),
  quantity: Number(line.quantity.replace(SPACES, '').replace(',', '.')),
  unitPriceExclTaxCents: parseEuros(line.price) ?? 0,
  vatRate: line.vatRate,
})
