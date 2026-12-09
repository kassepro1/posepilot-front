import type { InterventionStatus, Trade } from '../../shared/api/types'

export interface InterventionSummary {
  id: number
  reference: string
  customerName: string
  address: string
  trade: Trade
  status: InterventionStatus
  scheduledDate: string | null
  artisan: { id: number; name: string } | null
  createdAt: string
}

export interface HistoryEntry {
  from: InterventionStatus
  to: InterventionStatus
  at: string
}

export interface InterventionDetail extends InterventionSummary {
  allowedTransitions: InterventionStatus[]
  history: HistoryEntry[]
}

export interface ScheduleRequest {
  scheduledDate: string
  artisanId: number
}

/** Filtres et page de la liste, tels que lus dans l'URL (déjà validés). */
export interface InterventionListParams {
  status?: InterventionStatus
  artisanId?: string
  page: number
}
