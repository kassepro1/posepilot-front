import type { QuoteAction, QuoteStatus, VatRate } from '../../shared/api/types'

/** Contrat §2 `QuoteSummary` (spec 007). Montants en centimes, calculés par l'API (§7.2). */
export interface QuoteSummary {
  id: number
  number: string
  interventionId: number
  interventionReference: string
  customerName: string
  status: QuoteStatus
  /** `null` tant que le devis est `DRAFT`. */
  validUntil: string | null
  totalExclTaxCents: number
  totalVatCents: number
  totalInclTaxCents: number
  createdAt: string
}

export interface QuoteLine {
  description: string
  quantity: number
  unitPriceExclTaxCents: number
  vatRate: VatRate
  /** Total HT de la ligne, calculé par l'API. */
  lineExclTaxCents: number
}

export interface VatBreakdownEntry {
  vatRate: VatRate
  baseExclTaxCents: number
  vatCents: number
}

/** Contrat §2 `QuoteDetail`. */
export interface QuoteDetail extends QuoteSummary {
  version: number
  lines: QuoteLine[]
  vatBreakdown: VatBreakdownEntry[]
  sentAt: string | null
  decidedAt: string | null
  allowedActions: QuoteAction[]
}

/** Ligne envoyée à E27 et E28 : jamais de total (contrat §1, « Montants »). */
export type QuoteLineRequest = Omit<QuoteLine, 'lineExclTaxCents'>

/** Filtre et page de la liste, tels que lus dans l'URL (déjà validés). */
export interface QuoteListParams {
  status?: QuoteStatus
  page: number
}
