// Types calqués sur le contrat (docs/contrat-api.md, §1 et §2). Aucun champ inventé.

export const TRADES = ['KITCHEN', 'BATHROOM', 'CARPENTRY', 'FLOORING'] as const
export type Trade = (typeof TRADES)[number]

export const INTERVENTION_STATUSES = ['TO_SCHEDULE', 'SCHEDULED', 'IN_PROGRESS', 'DONE', 'CANCELLED'] as const
export type InterventionStatus = (typeof INTERVENTION_STATUSES)[number]

/** Demi-journée d'un rendez-vous. */
export const SLOTS = ['MORNING', 'AFTERNOON'] as const
export type Slot = (typeof SLOTS)[number]

export interface Artisan {
  id: number
  name: string
  trade: Trade
  phone: string
  active: boolean
}

export interface Page<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface FieldError {
  field: string
  message: string
}

export interface ProblemDetail {
  type: string
  title: string
  status: number
  detail: string
  instance: string
  code: string
  errors?: FieldError[]
}
