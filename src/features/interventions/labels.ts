import type { InterventionStatus } from '../../shared/api/types'

/** Verbe de l'action qui mène à chaque statut (présentation seulement : la liste vient de l'API). */
export const ACTION_LABELS: Record<InterventionStatus, string> = {
  TO_SCHEDULE: 'Déplanifier',
  SCHEDULED: 'Planifier',
  IN_PROGRESS: 'Démarrer',
  DONE: 'Terminer',
  CANCELLED: 'Annuler l’intervention',
}
