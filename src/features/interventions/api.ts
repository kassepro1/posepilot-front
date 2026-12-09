import { keepPreviousData, useIsMutating, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '../../shared/api/ApiError'
import { api } from '../../shared/api/client'
import type { Artisan, Page, Slot } from '../../shared/api/types'
import type {
  CreateInterventionRequest,
  Hold,
  HoldRequest,
  InterventionDetail,
  InterventionListParams,
  InterventionSummary,
  ScheduleRequest,
  TransitionRequest,
} from './types'

const BASE = '/api/v1/interventions'
const path = (id: string) => `${BASE}/${encodeURIComponent(id)}`

export const interventionKeys = {
  all: ['interventions'] as const,
  list: (params: InterventionListParams) => [...interventionKeys.all, 'list', params] as const,
  detail: (id: string) => [...interventionKeys.all, 'detail', id] as const,
  availableArtisans: (id: string, date: string, slot: Slot | '') =>
    [...interventionKeys.detail(id), 'available-artisans', date, slot] as const,
}

/** E1. `enabled: false` suspend l'appel (intervalle de dates invalide). */
export function useInterventions(params: InterventionListParams, enabled = true) {
  const query = new URLSearchParams({ page: String(params.page) })
  if (params.status) query.set('status', params.status)
  if (params.artisanId) query.set('artisanId', params.artisanId)
  if (params.customerId) query.set('customerId', params.customerId)
  if (params.q) query.set('q', params.q)
  if (params.dateFrom) query.set('dateFrom', params.dateFrom)
  if (params.dateTo) query.set('dateTo', params.dateTo)
  if (params.sort) query.set('sort', params.sort)
  return useQuery({
    queryKey: interventionKeys.list(params),
    queryFn: () => api.get<Page<InterventionSummary>>(`${BASE}?${query.toString()}`),
    placeholderData: keepPreviousData,
    enabled,
  })
}

/** E2 */
export function useIntervention(id: string) {
  return useQuery({
    queryKey: interventionKeys.detail(id),
    queryFn: () => api.get<InterventionDetail>(path(id)),
  })
}

/** E5 : demandé seulement une fois la date et le créneau choisis. */
export function useAvailableArtisans(id: string, date: string, slot: Slot | '', enabled: boolean) {
  return useQuery({
    queryKey: interventionKeys.availableArtisans(id, date, slot),
    queryFn: () => api.get<Artisan[]>(`${path(id)}/available-artisans?${new URLSearchParams({ date, slot }).toString()}`),
    enabled: enabled && date !== '' && slot !== '',
  })
}

/** Redemande E5 (créneau pris entre-temps). */
export function useRefreshAvailableArtisans(id: string) {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: [...interventionKeys.detail(id), 'available-artisans'] })
}

/** Relit E2 (et ce qui en dépend) : « Recharger » après un STALE_VERSION. */
export function useReloadIntervention(id: string) {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: interventionKeys.detail(id) })
}

/** Après succès, tout ce qui touche aux interventions est rechargé (pas de mise à jour optimiste). */
function useInterventionMutation<TBody>(id: string, action: 'transitions' | 'schedule') {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: [...interventionKeys.detail(id), action],
    mutationFn: (body: TBody) => api.post<InterventionDetail>(`${path(id)}/${action}`, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: interventionKeys.all }),
  })
}

/** E11 : la réponse porte l'`id` de l'intervention créée. */
export function useCreateIntervention() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (request: CreateInterventionRequest) => api.post<InterventionDetail>(BASE, request),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: interventionKeys.all }),
  })
}

/** E3 */
export const useChangeStatus = (id: string) => useInterventionMutation<TransitionRequest>(id, 'transitions')

/** E4 */
export const useSchedule = (id: string) => useInterventionMutation<ScheduleRequest>(id, 'schedule')

/** Vrai tant qu'une transition ou une planification de cette intervention est en cours. */
export const useInterventionBusy = (id: string) => useIsMutating({ mutationKey: interventionKeys.detail(id) }) > 0

/** E8 */
export const postHold = (id: string, request: HoldRequest) => api.post<Hold>(`${path(id)}/holds`, request)

/** E9 : keepalive pour partir même quand l'onglet se ferme ; idempotent côté API. */
export const deleteHold = (id: string, holdId: string) =>
  api.delete(`${path(id)}/holds/${encodeURIComponent(holdId)}`, { keepalive: true })

/** `409 STALE_VERSION` : l'intervention a changé depuis l'affichage (contrat §5.1). */
export const isStaleVersion = (error: unknown) => error instanceof ApiError && error.code === 'STALE_VERSION'
