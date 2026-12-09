import { useIsMutating, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '../../shared/api/ApiError'
import { artisanKeys } from '../../shared/api/artisans'
import { api } from '../../shared/api/client'
import type { Artisan, DocumentType, Me } from '../../shared/api/types'
import { meKey } from '../../shared/auth/me'
import type { ArtisanProfile, ArtisanRequest, Invitation } from './types'

export { useArtisans } from '../../shared/api/artisans'

const path = (id: string) => `/api/v1/artisans/${encodeURIComponent(id)}`

/** E7 */
export function useCreateArtisan() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (artisan: ArtisanRequest) => api.post<Artisan>('/api/v1/artisans', artisan),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: artisanKeys.lists }),
  })
}

/** E16 */
export function useArtisanProfile(id: string) {
  return useQuery({ queryKey: artisanKeys.profile(id), queryFn: () => api.get<ArtisanProfile>(path(id)) })
}

/** Relit E16 : « Recharger » après un STALE_VERSION. */
export function useReloadArtisanProfile(id: string) {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: artisanKeys.profile(id) })
}

/**
 * Écriture sur la fiche (E17 à E22) : la fiche renvoyée (`200`) devient la donnée affichée, avec sa
 * nouvelle `version` ; les listes sont à relire. Pas de mise à jour optimiste.
 */
function useProfileWrite<TBody>(id: string, action: string, write: (body: TBody) => Promise<ArtisanProfile>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: [...artisanKeys.profile(id), action],
    mutationFn: write,
    onSuccess: (profile) => {
      queryClient.setQueryData(artisanKeys.profile(id), profile)
      void queryClient.invalidateQueries({ queryKey: artisanKeys.lists })
    },
  })
}

/** E17 */
export const useUpdateArtisan = (id: string) =>
  useProfileWrite(id, 'update', (body: ArtisanRequest & { version: number }) => api.put<ArtisanProfile>(path(id), body))

/** E18 */
export const useSaveDocument = (id: string) =>
  useProfileWrite(id, 'document', ({ type, ...body }: { type: DocumentType; reference: string; expiresOn: string | null; version: number }) =>
    api.put<ArtisanProfile>(`${path(id)}/documents/${type}`, body))

/** E19 : `version` en paramètre de requête (un DELETE n'a pas de corps). */
export const useRemoveDocument = (id: string) =>
  useProfileWrite(id, 'remove-document', ({ type, version }: { type: DocumentType; version: number }) =>
    api.delete<ArtisanProfile>(`${path(id)}/documents/${type}?${new URLSearchParams({ version: String(version) }).toString()}`))

/** E20, E21, E22 */
export const useOnboarding = (id: string, step: 'submit' | 'approve' | 'reject') =>
  useProfileWrite(id, step, (body: { version: number; reason?: string }) => api.post<ArtisanProfile>(`${path(id)}/onboarding/${step}`, body))

/** Vrai tant qu'une écriture sur cette fiche est en cours : toutes les actions sont désactivées. */
export const useProfileBusy = (id: string) => useIsMutating({ mutationKey: artisanKeys.profile(id) }) > 0

/**
 * E23. Le code n'est montré qu'une fois : il est remis à `onIssued` (état local de l'écran) et n'entre
 * dans aucun cache TanStack (la mutation ne garde ni réponse ni variables), aucun stockage, aucune URL.
 */
export function useInvitation(id: string, onIssued: (invitation: Invitation) => void) {
  return useMutation({
    mutationKey: [...artisanKeys.profile(id), 'invitation'],
    mutationFn: async () => { onIssued(await api.post<Invitation>(`${path(id)}/invitation`, undefined)) },
  })
}

/**
 * E24 : la réponse est le nouveau `Me` (relu : `artisanId` renseigné). Le code est lu dans l'état local
 * du formulaire au moment de l'envoi : il n'est pas une variable de la mutation, donc dans aucun cache.
 */
export function useClaimInvitation(invitationCode: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => api.post<Me>('/api/v1/me/artisan-link', { invitationCode: invitationCode.trim() }),
    onSuccess: (me) => { queryClient.setQueryData(meKey, me) },
  })
}

/** Phrase fixe du `409 STALE_VERSION` (le `detail` n'est pas contractuel). */
export const STALE_PROFILE = 'La fiche a été modifiée entre-temps.'

/** `409 STALE_VERSION` : la fiche a changé depuis l'affichage (contrat §5.1). */
export const isStaleVersion = (error: unknown) => error instanceof ApiError && error.code === 'STALE_VERSION'
