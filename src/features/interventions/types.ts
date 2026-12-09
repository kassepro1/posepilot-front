import type { InterventionStatus, Slot, Trade } from '../../shared/api/types'

export interface InterventionSummary {
  id: number
  reference: string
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

/** Filtres et page de la liste, tels que lus dans l'URL (déjà validés). */
export interface InterventionListParams {
  status?: InterventionStatus
  artisanId?: string
  q?: string
  dateFrom?: string
  dateTo?: string
  page: number
}
