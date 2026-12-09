import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'
import type { Me } from '../api/types'
import { navigationFor, type NavItem } from './navigation'

/** E10 : l'utilisateur connecté et ses rôles, tels que l'API les reconnaît. Seule source des rôles du front. */
export function useMe() {
  return useQuery({ queryKey: ['me'], queryFn: () => api.get<Me>('/api/v1/me'), staleTime: Infinity })
}

/**
 * Entrées de navigation de l'utilisateur (vides pendant le chargement de E10). Les écrans s'y réfèrent
 * pour afficher un lien ou un bouton (« a l'entrée Clients ») : affichage seulement, l'API décide.
 */
export function useNavigation(): NavItem[] {
  const me = useMe()
  return me.data ? navigationFor(me.data.roles) : []
}
