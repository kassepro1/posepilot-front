import type { InterventionStatus } from '../../shared/api/types'

/** Contrat §2 `Dashboard` (E39, spec 010). Chaque nombre est calculé par l'API : l'écran l'affiche tel quel. */
export interface Dashboard {
  weekStart: string
  weekEnd: string
  interventionsByStatus: Record<InterventionStatus, number>
  readyToSchedule: number
  scheduledThisWeek: number
  quotes: QuoteCounts
  artisanWorkload: ArtisanWorkload[]
}

export interface QuoteCounts {
  sent: number
  accepted: number
  refused: number
  expired: number
  /** `null` quand aucun devis n'est décidé ni expiré (contrat §3.7). */
  acceptanceRate: number | null
}

export interface ArtisanWorkload {
  artisan: { id: number; name: string }
  occupiedSlots: number
  availableSlots: number
}
