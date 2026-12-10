import { useIsMutating, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '../../shared/api/ApiError'
import { artisanKeys } from '../../shared/api/artisans'
import { api } from '../../shared/api/client'
import type { Artisan } from '../../shared/api/types'
import type { Availability, UnavailabilityRequest, WeeklySlot } from './types'

const path = (id: string) => `/api/v1/artisans/${encodeURIComponent(id)}`
const availabilityKey = (id: string) => [...artisanKeys.all, 'availability', id] as const

/** E32 */
export function useAvailability(id: string) {
  return useQuery({ queryKey: availabilityKey(id), queryFn: () => api.get<Availability>(`${path(id)}/availability`) })
}

/** Relit E32 : « Recharger » après un STALE_VERSION. */
export function useReloadAvailability(id: string) {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: availabilityKey(id) })
}

/** E16, pour le seul nom de l'artisan (retour vers sa fiche, côté magasin) ; même cache que la fiche. */
export function useArtisanName(id: string, enabled: boolean) {
  return useQuery({ queryKey: artisanKeys.profile(id), queryFn: () => api.get<Artisan>(path(id)), enabled, select: (artisan) => artisan.name })
}

/**
 * E33, E34 : la réponse (`Availability`) devient la donnée affichée. Pas de mise à jour optimiste. Seul E33 vérifie
 * et incrémente la `version`, partagée avec la fiche (contrat §5.1) : la fiche est alors à relire.
 */
function useAvailabilityWrite<TBody>(id: string, action: string, write: (body: TBody) => Promise<Availability>, versioned = false) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: [...availabilityKey(id), action],
    mutationFn: write,
    onSuccess: (availability) => {
      queryClient.setQueryData(availabilityKey(id), availability)
      if (versioned) void queryClient.invalidateQueries({ queryKey: artisanKeys.profile(id) })
    },
  })
}

/** E33 : remplace tout le modèle hebdomadaire. */
export const useSaveWeekly = (id: string) =>
  useAvailabilityWrite(id, 'weekly', (body: { weekly: WeeklySlot[]; version: number }) => api.put<Availability>(`${path(id)}/availability/weekly`, body), true)

/** E34 : `201` avec le corps, sans `Location` ; pas de `version`. */
export const useAddUnavailability = (id: string) =>
  useAvailabilityWrite(id, 'add', (body: UnavailabilityRequest) => api.post<Availability>(`${path(id)}/unavailabilities`, body))

/** E35 : `204` sans corps, même sur une ligne déjà retirée ; la liste se relit. */
export function useRemoveUnavailability(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: [...availabilityKey(id), 'remove'],
    mutationFn: (unavailabilityId: number) => api.delete(`${path(id)}/unavailabilities/${String(unavailabilityId)}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: availabilityKey(id) }),
  })
}

/** Vrai tant qu'une écriture sur ces disponibilités est en cours : toutes les actions sont désactivées. */
export const useAvailabilityBusy = (id: string) => useIsMutating({ mutationKey: availabilityKey(id) }) > 0

/** `409 STALE_VERSION` (contrat §5.1). */
export const isStaleVersion = (error: unknown) => error instanceof ApiError && error.code === 'STALE_VERSION'
