import type { Conflict, FieldError, ProblemDetail } from './types'

export const GENERIC_ERROR = 'Une erreur inattendue est survenue. Réessayez dans un instant.'
export const NETWORK_ERROR = 'Le serveur est injoignable. Vérifiez votre connexion, puis réessayez.'

/** Toute réponse non 2xx de l'API. `detail` est toujours affichable tel quel. */
export class ApiError extends Error {
  readonly status: number
  readonly code: string | null
  readonly detail: string
  readonly errors: FieldError[]
  /** `409 UNAVAILABILITY_CONFLICT` (spec 008) : les rendez-vous en cause, tels que reçus ; vide ailleurs. */
  readonly conflicts: Conflict[]

  constructor(status: number, problem?: ProblemDetail, fallback = GENERIC_ERROR) {
    const detail = problem?.detail ?? fallback
    super(detail)
    this.name = 'ApiError'
    this.status = status
    this.code = problem?.code ?? null
    this.detail = detail
    this.errors = problem?.errors ?? []
    this.conflicts = problem?.conflicts ?? []
  }

  /** Message du champ `field` dans un `VALIDATION_ERROR`, s'il y en a un. */
  fieldError(field: string): string | undefined {
    return this.errors.find((e) => e.field === field)?.message
  }
}
