import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../shared/api/client'
import type { Artisan, InterventionStatus, Page } from '../../shared/api/types'
import type { InterventionDetail, InterventionListParams, InterventionSummary, ScheduleRequest } from './types'

const BASE = '/api/v1/interventions'

export const interventionKeys = {
  all: ['interventions'] as const,
  list: (params: InterventionListParams) => [...interventionKeys.all, 'list', params] as const,
  detail: (id: string) => [...interventionKeys.all, 'detail', id] as const,
  availableArtisans: (id: string, date: string) => [...interventionKeys.detail(id), 'available-artisans', date] as const,
}

/** E1 */
export function useInterventions(params: InterventionListParams) {
  const query = new URLSearchParams({ page: String(params.page) })
  if (params.status) query.set('status', params.status)
  if (params.artisanId) query.set('artisanId', params.artisanId)
  return useQuery({
    queryKey: interventionKeys.list(params),
    queryFn: () => api.get<Page<InterventionSummary>>(`${BASE}?${query.toString()}`),
    placeholderData: keepPreviousData,
  })
}

/** E2 */
export function useIntervention(id: string) {
  return useQuery({
    queryKey: interventionKeys.detail(id),
    queryFn: () => api.get<InterventionDetail>(`${BASE}/${encodeURIComponent(id)}`),
  })
}

/** E5 : demandé seulement une fois la date choisie. */
export function useAvailableArtisans(id: string, date: string) {
  return useQuery({
    queryKey: interventionKeys.availableArtisans(id, date),
    queryFn: () =>
      api.get<Artisan[]>(`${BASE}/${encodeURIComponent(id)}/available-artisans?${new URLSearchParams({ date }).toString()}`),
    enabled: date !== '',
  })
}

/** Après succès, tout ce qui touche aux interventions est rechargé (pas de mise à jour optimiste). */
function useInterventionMutation<TBody>(id: string, action: 'transitions' | 'schedule') {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: TBody) => api.post<InterventionDetail>(`${BASE}/${encodeURIComponent(id)}/${action}`, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: interventionKeys.all }),
  })
}

/** E3 */
export const useChangeStatus = (id: string) => useInterventionMutation<{ to: InterventionStatus }>(id, 'transitions')

/** E4 */
export const useSchedule = (id: string) => useInterventionMutation<ScheduleRequest>(id, 'schedule')
