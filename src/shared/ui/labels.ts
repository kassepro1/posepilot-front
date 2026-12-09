import type { InterventionStatus, Trade } from '../api/types'

export const STATUS_LABELS: Record<InterventionStatus, string> = {
  TO_SCHEDULE: 'À planifier',
  SCHEDULED: 'Planifiée',
  IN_PROGRESS: 'En cours',
  DONE: 'Terminée',
  CANCELLED: 'Annulée',
}

export const TRADE_LABELS: Record<Trade, string> = {
  CUISINE: 'Cuisine',
  SALLE_DE_BAIN: 'Salle de bain',
  MENUISERIE: 'Menuiserie',
  REVETEMENT_SOL: 'Revêtement de sol',
}
