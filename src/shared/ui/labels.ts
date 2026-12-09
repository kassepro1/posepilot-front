// Table de traduction unique : tout libellé français d'une valeur du contrat vient d'ici.
// Un Record par enum : une valeur sans libellé ne compile pas.
import type { InterventionStatus, Role, Slot, Trade } from '../api/types'

export const STATUS_LABELS: Record<InterventionStatus, string> = {
  TO_SCHEDULE: 'À planifier',
  SCHEDULED: 'Planifiée',
  IN_PROGRESS: 'En cours',
  DONE: 'Terminée',
  CANCELLED: 'Annulée',
}

/** Verbe de l'action qui mène à chaque statut (présentation seulement : la liste vient de l'API). */
export const ACTION_LABELS: Record<InterventionStatus, string> = {
  TO_SCHEDULE: 'Déplanifier',
  SCHEDULED: 'Planifier',
  IN_PROGRESS: 'Démarrer',
  DONE: 'Terminer',
  CANCELLED: 'Annuler l’intervention',
}

export const TRADE_LABELS: Record<Trade, string> = {
  KITCHEN: 'Cuisine',
  BATHROOM: 'Salle de bain',
  CARPENTRY: 'Menuiserie',
  FLOORING: 'Revêtement de sol',
}

/** En minuscules : il suit une date (« 15/12/2026 matin »). */
export const SLOT_LABELS: Record<Slot, string> = {
  MORNING: 'matin',
  AFTERNOON: 'après-midi',
}

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: 'Administrateur',
  STORE: 'Magasin',
  ARTISAN: 'Intervenant',
  CUSTOMER: 'Client',
}
