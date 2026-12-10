import { readPage } from '../../shared/ui/urlParams'
import type { NotificationListParams } from './types'

// Les paramètres d'URL viennent de l'utilisateur : liste blanche avant tout usage.

export function readNotificationListParams(search: URLSearchParams): NotificationListParams {
  return { unreadOnly: search.get('unreadOnly') === 'true', page: readPage(search.get('page')) }
}

export function writeNotificationListParams(params: NotificationListParams): URLSearchParams {
  const search = new URLSearchParams()
  if (params.unreadOnly) search.set('unreadOnly', 'true')
  if (params.page > 0) search.set('page', String(params.page))
  return search
}
