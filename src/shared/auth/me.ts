import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'
import type { Me } from '../api/types'
import { navigationFor, type NavItem } from './navigation'

export const meKey = ['me'] as const

/** E10 : l'utilisateur connecté et ses rôles, tels que l'API les reconnaît. Seule source des rôles du front. */
export function useMe() {
  return useQuery({ queryKey: meKey, queryFn: () => api.get<Me>('/api/v1/me'), staleTime: Infinity })
}

/**
 * Fiche artisan liée au compte (`Me.artisanId`, spec 006) : `null` tant que le compte n'est pas lié. Seule
 * porte des features vers E10 : elles ne lisent jamais les rôles (AC-39).
 */
export function useLinkedArtisan() {
  const me = useMe()
  return { isPending: me.isPending, error: me.error, artisanId: me.data?.artisanId ?? null }
}

/**
 * Entrées de navigation de l'utilisateur (vides pendant le chargement de E10). Les écrans s'y réfèrent
 * pour afficher un lien ou un bouton (« a l'entrée Clients ») : affichage seulement, l'API décide.
 */
export function useNavigation(): NavItem[] {
  const me = useMe()
  return me.data ? navigationFor(me.data.roles) : []
}
