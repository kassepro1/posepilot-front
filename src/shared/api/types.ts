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

export const ROLES = ['ADMIN', 'STORE', 'ARTISAN', 'CUSTOMER'] as const
export type Role = (typeof ROLES)[number]

/** Réponse de E10 (spec 004) : qui est connecté, et les rôles que l'API lui reconnaît. */
export interface Me {
  sub: string
  name: string
  roles: Role[]
  artisanId: number | null
  customerId: number | null
}

/** Fiche client (spec 005). `email`, `phone`, `address` : `null` pour un client repris d'avant la 005. */
export interface Customer {
  id: number
  name: string
  email: string | null
  phone: string | null
  address: string | null
}
