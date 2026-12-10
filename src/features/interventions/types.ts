import type { InterventionStatus, QuoteStatus, Slot, Trade } from '../../shared/api/types'

export interface InterventionSummary {
  id: number
  reference: string
  /** Spec 005 : la fiche client (E14). */
  customerId: number
  customerName: string
  address: string
  trade: Trade
  status: InterventionStatus
  /** `scheduledDate` et `slot` sont renseignés ou `null` ensemble. */
  scheduledDate: string | null
  slot: Slot | null
  artisan: { id: number; name: string } | null
  createdAt: string
}

export interface HistoryEntry {
  from: InterventionStatus
  to: InterventionStatus
  at: string
}

export interface InterventionDetail extends InterventionSummary {
  /** Verrouillage optimiste : renvoyée telle quelle à E3 et E4. */
  version: number
  allowedTransitions: InterventionStatus[]
  /** Spec 007 : l'appelant peut planifier maintenant (rôle, statut, devis accepté) ; seul critère du formulaire. */
  schedulable: boolean
  /** Spec 007 : le devis accepté, sinon le plus récent visible, sinon `null`. */
  quote: { id: number; number: string; status: QuoteStatus } | null
  history: HistoryEntry[]
}

/** Corps de E3. */
export interface TransitionRequest {
  to: InterventionStatus
  version: number
}

/** Corps de E8. */
export interface HoldRequest {
  artisanId: number
  scheduledDate: string
  slot: Slot
}

/** Corps de E4. */
export interface ScheduleRequest extends HoldRequest {
  version: number
}

/** Réponse de E8. */
export interface Hold {
  holdId: string
  expiresAt: string
  /** Nom du collaborateur qui a posé le hold (spec 004). */
  heldBy: string
}

/** Corps de E11 (spec 005). */
export interface CreateInterventionRequest {
  customerId: number
  address: string
  trade: Trade
}

/** Tri de E1 (spec 005). */
export type InterventionSort = 'CREATED_DESC' | 'SCHEDULED_ASC'

/** Filtres et page de la liste, tels que lus dans l'URL (déjà validés). */
export interface InterventionListParams {
  status?: InterventionStatus
  artisanId?: string
  customerId?: string
  sort?: InterventionSort
  q?: string
  dateFrom?: string
  dateTo?: string
  page: number
}
