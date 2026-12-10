import type { Notification } from './types'

/**
 * Où mène une notification : le devis, sinon l'intervention, sinon la fiche de l'artisan ; `null` : on reste
 * sur la liste. Affichage seulement : l'accès à la cible est décidé par l'API (un `404` s'affiche). Le `type`
 * n'entre pas en compte (AC-74).
 */
export function notificationTarget(notification: Notification): string | null {
  if (notification.quoteId !== null) return `/quotes/${String(notification.quoteId)}`
  if (notification.interventionId !== null) return `/interventions/${String(notification.interventionId)}`
  if (notification.artisanId !== null) return `/artisans/${String(notification.artisanId)}`
  return null
}
