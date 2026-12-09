import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'
import type { Me } from '../api/types'

/** E10 : l'utilisateur connecté et ses rôles, tels que l'API les reconnaît. Seule source des rôles du front. */
export function useMe() {
  return useQuery({ queryKey: ['me'], queryFn: () => api.get<Me>('/api/v1/me'), staleTime: Infinity })
}
