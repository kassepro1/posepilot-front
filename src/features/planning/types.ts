import type { Slot, SlotState, Trade } from '../../shared/api/types'

/** Contrat §2 `Planning` (E40, spec 010) : 14 demi-journées par intervenant, triées par l'API. */
export interface Planning {
  weekStart: string
  days: string[]
  artisans: PlanningRow[]
}

export interface PlanningRow {
  artisan: { id: number; name: string; trades: Trade[] }
  slots: PlanningSlot[]
}

export interface PlanningSlot {
  date: string
  slot: Slot
  /** Décidé par l'API ; l'écran ne croise ni rendez-vous, ni holds, ni disponibilités. */
  state: SlotState
  intervention: { id: number; reference: string } | null
  heldBy: string | null
}

/** Paramètres de E40, tels que lus dans l'URL (déjà passés par la liste blanche). */
export interface PlanningParams {
  /** Un lundi ; absent : l'API prend la semaine d'aujourd'hui. */
  weekStart?: string
  trade?: Trade
}
