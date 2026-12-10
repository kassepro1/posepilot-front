import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '../../shared/api/ApiError'
import { api } from '../../shared/api/client'
import type { Page } from '../../shared/api/types'
import type { Notification, NotificationListParams, UnreadCount } from './types'

const BASE = '/api/v1/notifications'

/** Pas de temps réel (décision D25) : E37 est redemandé toutes les 30 s, onglet visible seulement. */
export const UNREAD_POLL_MS = 30_000

export const notificationKeys = {
  all: ['notifications'] as const,
  list: (params: NotificationListParams) => [...notificationKeys.all, 'list', params] as const,
  unreadCount: ['notifications', 'unread-count'] as const,
}

/** Une réponse `4xx` (`429`, `403`, `404`…) est un refus : on ne relance pas l'interrogation (contrat §6.7). */
const isRefused = (error: unknown) => error instanceof ApiError && error.status >= 400 && error.status < 500

/** E36 : l'API ne renvoie que les notifications de l'appelant ; aucun identifiant envoyé. */
export function useNotifications(params: NotificationListParams) {
  const query = new URLSearchParams({ page: String(params.page) })
  if (params.unreadOnly) query.set('unreadOnly', 'true')
  return useQuery({
    queryKey: notificationKeys.list(params),
    queryFn: () => api.get<Page<Notification>>(`${BASE}?${query.toString()}`),
    placeholderData: keepPreviousData,
  })
}

/**
 * E37, pour la barre. Interrogé toutes les 30 s tant que l'onglet est visible (`refetchIntervalInBackground`
 * à `false` : TanStack Query suit `document.visibilityState`). Après un refus, l'interrogation s'arrête ; elle
 * reprend au prochain succès (après une lecture, par exemple). Aucune relance immédiate : `retry` global.
 */
export function useUnreadCount() {
  return useQuery({
    queryKey: notificationKeys.unreadCount,
    queryFn: () => api.get<UnreadCount>(`${BASE}/unread-count`),
    refetchInterval: (query) => (isRefused(query.state.error) ? false : UNREAD_POLL_MS),
    refetchIntervalInBackground: false,
  })
}

/**
 * E38 (idempotent côté API). Liste et pastille sont relues ensuite. Le rappel vit dans les options de
 * `useMutation` : il part même si l'écran a été quitté pour la cible (leçon L3).
 */
export function useMarkRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api.post<undefined>(`${BASE}/${String(id)}/read`, undefined),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: notificationKeys.all }),
  })
}
