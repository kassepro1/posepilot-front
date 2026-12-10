import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api } from '../../shared/api/client'
import { writePlanningParams } from './planningParams'
import type { Planning, PlanningParams } from './types'

/** E40 : un `ARTISAN` ne reçoit que sa ligne (l'API cloisonne) ; aucun identifiant n'est envoyé. */
export function usePlanning(params: PlanningParams) {
  const query = writePlanningParams(params).toString()
  return useQuery({
    queryKey: ['planning', params],
    queryFn: () => api.get<Planning>(query ? `/api/v1/planning?${query}` : '/api/v1/planning'),
    placeholderData: keepPreviousData,
  })
}
