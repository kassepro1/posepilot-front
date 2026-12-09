// Validation locale : ergonomie seulement (formats du contrat §3). L'API reste l'autorité :
// une saisie acceptée ici peut être refusée par elle, et ce refus s'affiche.
import type { Slot } from '../../shared/api/types'
import type { InterventionListParams } from './types'

export interface ScheduleInput {
  scheduledDate: string
  slot: Slot | ''
  artisanId: string
}

export type ScheduleErrors = Partial<Record<keyof ScheduleInput, string>>

const pad = (n: number) => String(n).padStart(2, '0')
const isoDate = (date: Date) => `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

/** Date du jour du navigateur (l'API compte en Europe/Paris : elle tranche autour de minuit). */
export const localToday = () => isoDate(new Date())

/** Même jour l'année suivante ; le 29 février donne le 28, comme l'API. */
export function oneYearAfter(iso: string): string {
  const [year = 0, month = 1, day = 1] = iso.split('-').map(Number)
  const next = new Date(year + 1, month - 1, day)
  return isoDate(next.getMonth() === month - 1 ? next : new Date(year + 1, month, 0))
}

/** Les dates ISO se comparent comme des chaînes. */
export function validateDateRange({ dateFrom, dateTo }: Pick<InterventionListParams, 'dateFrom' | 'dateTo'>): string | undefined {
  return dateFrom && dateTo && dateFrom > dateTo
    ? 'La date de fin doit être égale ou postérieure à la date de début.'
    : undefined
}

export function validateScheduleDate(scheduledDate: string, today: string): string | undefined {
  if (!scheduledDate) return 'La date est obligatoire.'
  if (scheduledDate < today) return 'Choisissez aujourd’hui ou une date à venir.'
  if (scheduledDate > oneYearAfter(today)) return 'Choisissez une date à un an au plus.'
  return undefined
}

export function validateSchedule(input: ScheduleInput, today: string): ScheduleErrors {
  const errors: ScheduleErrors = {}
  const date = validateScheduleDate(input.scheduledDate, today)
  if (date) errors.scheduledDate = date
  if (!input.slot) errors.slot = 'Le créneau est obligatoire.'
  if (!input.artisanId) errors.artisanId = 'L’artisan est obligatoire.'
  return errors
}
