import { useQuery } from '@tanstack/react-query'
import { api } from '../../shared/api/client'
import type { Dashboard } from './types'

/** E39 : indicateurs calculés par l'API (contrat §3.7), sans paramètre. */
export function useDashboard() {
  return useQuery({ queryKey: ['dashboard'], queryFn: () => api.get<Dashboard>('/api/v1/dashboard') })
}
