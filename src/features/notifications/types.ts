/**
 * Contrat §2 `Notification` (spec 009). `type` reste une chaîne : le contrat (§8.3) permet d'ajouter des types
 * sans rupture, et rien dans le front n'en dépend (AC-74). `message` est écrit par le serveur, en français.
 */
export interface Notification {
  id: number
  type: string
  message: string
  interventionId: number | null
  quoteId: number | null
  artisanId: number | null
  createdAt: string
  read: boolean
}

/** Réponse de E37. */
export interface UnreadCount {
  count: number
}

/** Filtre et page de la liste, tels que lus dans l'URL (déjà validés). */
export interface NotificationListParams {
  unreadOnly: boolean
  page: number
}
