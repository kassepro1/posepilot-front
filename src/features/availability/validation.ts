// Validation locale : ergonomie seulement (formats de E34, contrat §3.5). L'API reste l'autorité, et la
// présence d'un rendez-vous sur la période n'est jamais testée ici : c'est son `409 UNAVAILABILITY_CONFLICT`.
import { oneYearAfter } from '../../shared/ui/today'
import type { UnavailabilityInput, UnavailabilityRequest } from './types'

export type UnavailabilityErrors = Partial<Record<keyof UnavailabilityInput, string>>

const MAX_REASON = 200
const TOO_FAR = 'Choisissez une date à un an au plus.'

/** `today` : date locale `YYYY-MM-DD` (l'API tranche avec la sienne). Les dates ISO se comparent comme des chaînes. */
export function validateUnavailability({ dateFrom, dateTo, reason }: UnavailabilityInput, today: string): UnavailabilityErrors {
  const errors: UnavailabilityErrors = {}
  const limit = oneYearAfter(today)
  if (!dateFrom) errors.dateFrom = 'La date de début est obligatoire.'
  else if (dateFrom < today) errors.dateFrom = 'Choisissez aujourd’hui ou une date à venir.'
  else if (dateFrom > limit) errors.dateFrom = TOO_FAR
  if (!dateTo) errors.dateTo = 'La date de fin est obligatoire.'
  else if (dateFrom && dateTo < dateFrom) errors.dateTo = 'La date de fin doit être égale ou postérieure à la date de début.'
  else if (dateTo > limit) errors.dateTo = TOO_FAR
  if (reason.trim().length > MAX_REASON) errors.reason = 'Le motif fait 200 caractères au plus.'
  return errors
}

/** Corps de E34 : `slot: null` pour les journées entières, motif vide → `null`. */
export function toUnavailabilityRequest({ dateFrom, dateTo, slot, reason }: UnavailabilityInput): UnavailabilityRequest {
  return { dateFrom, dateTo, slot: slot || null, reason: reason.trim() || null }
}
