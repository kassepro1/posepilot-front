// Types calqués sur le contrat (docs/contrat-api.md, §1 et §2). Aucun champ inventé.

export const TRADES = ['KITCHEN', 'BATHROOM', 'CARPENTRY', 'FLOORING'] as const
export type Trade = (typeof TRADES)[number]

export const INTERVENTION_STATUSES = ['TO_SCHEDULE', 'SCHEDULED', 'IN_PROGRESS', 'DONE', 'CANCELLED'] as const
export type InterventionStatus = (typeof INTERVENTION_STATUSES)[number]

/** Demi-journée d'un rendez-vous. */
export const SLOTS = ['MORNING', 'AFTERNOON'] as const
export type Slot = (typeof SLOTS)[number]

/** Spec 006 (contrat §1). */
export const ENGAGEMENT_TYPES = ['EMPLOYEE', 'SELF_EMPLOYED'] as const
export type EngagementType = (typeof ENGAGEMENT_TYPES)[number]

export const ONBOARDING_STATUSES = ['INVITED', 'DOCUMENTS_PENDING', 'UNDER_REVIEW', 'ACTIVE', 'REJECTED'] as const
export type OnboardingStatus = (typeof ONBOARDING_STATUSES)[number]

export const DOCUMENT_TYPES = ['DECENNIAL_INSURANCE', 'PROFESSIONAL_LIABILITY', 'KBIS', 'INSEE_NOTICE', 'EMPLOYMENT_CONTRACT'] as const
export type DocumentType = (typeof DOCUMENT_TYPES)[number]

export const REQUIREMENTS = ['TRADES', 'SIRET', 'INSURANCE', 'COMPANY_REGISTRATION', 'EMPLOYMENT_CONTRACT'] as const
export type Requirement = (typeof REQUIREMENTS)[number]

export const ARTISAN_ACTIONS = ['EDIT', 'SUBMIT', 'APPROVE', 'REJECT', 'INVITE'] as const
export type ArtisanAction = (typeof ARTISAN_ACTIONS)[number]

/** Spec 007 (contrat §1). `EXPIRED` est un statut effectif, lu par l'API (§7.1). */
export const QUOTE_STATUSES = ['DRAFT', 'SENT', 'ACCEPTED', 'REFUSED', 'EXPIRED'] as const
export type QuoteStatus = (typeof QUOTE_STATUSES)[number]

export const VAT_RATES = ['VAT_5_5', 'VAT_10', 'VAT_20'] as const
export type VatRate = (typeof VAT_RATES)[number]

export const QUOTE_ACTIONS = ['EDIT', 'SEND', 'ACCEPT', 'REFUSE'] as const
export type QuoteAction = (typeof QUOTE_ACTIONS)[number]

/** Spec 008 (contrat §1). */
export const DAYS_OF_WEEK = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'] as const
export type DayOfWeek = (typeof DAYS_OF_WEEK)[number]

/** Spec 010 (contrat §1) : état d'une demi-journée du planning, décidé par l'API (premier cas vrai, §3.7). */
export const SLOT_STATES = ['FREE', 'HELD', 'BUSY', 'OFF'] as const
export type SlotState = (typeof SLOT_STATES)[number]

/** Contrat §2 `Artisan` (spec 006 : `trades`, type d'engagement, SIRET, onboarding). */
export interface Artisan {
  id: number
  name: string
  trades: Trade[]
  phone: string
  active: boolean
  engagementType: EngagementType
  /** `null` pour un `EMPLOYEE`. */
  siret: string | null
  onboardingStatus: OnboardingStatus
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
  /** `409 UNAVAILABILITY_CONFLICT` seulement (spec 008, contrat §4) : les rendez-vous qui empêchent l'opération. */
  conflicts?: Conflict[]
}

/** Rendez-vous en conflit avec une indisponibilité ou un retrait de disponibilité (contrat §4). */
export interface Conflict {
  interventionId: number
  reference: string
  scheduledDate: string
  slot: Slot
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
