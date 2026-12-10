import type { DayOfWeek, Slot } from '../../shared/api/types'

/** Demi-journée du modèle hebdomadaire (contrat §2 `Availability.weekly`). */
export interface WeeklySlot {
  dayOfWeek: DayOfWeek
  slot: Slot
}

/** Indisponibilité ponctuelle ; `slot: null` = journées entières. */
export interface Unavailability {
  id: number
  dateFrom: string
  dateTo: string
  slot: Slot | null
  reason: string | null
}

/** Contrat §2 `Availability` (E32 à E34). `version` est celle de la fiche artisan. */
export interface Availability {
  version: number
  weekly: WeeklySlot[]
  unavailabilities: Unavailability[]
}

/** Saisie du formulaire d'indisponibilité, avant normalisation (`slot` vide = journées entières). */
export interface UnavailabilityInput {
  dateFrom: string
  dateTo: string
  slot: Slot | ''
  reason: string
}

/** Corps de E34. */
export interface UnavailabilityRequest {
  dateFrom: string
  dateTo: string
  slot: Slot | null
  reason: string | null
}
