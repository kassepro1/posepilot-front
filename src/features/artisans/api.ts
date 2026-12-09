import { useMutation, useQueryClient } from '@tanstack/react-query'
import { artisanKeys } from '../../shared/api/artisans'
import { api } from '../../shared/api/client'
import type { Artisan } from '../../shared/api/types'
import type { NewArtisan } from './types'

export { useArtisans } from '../../shared/api/artisans'

/** E7 */
export function useCreateArtisan() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (artisan: NewArtisan) => api.post<Artisan>('/api/v1/artisans', artisan),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: artisanKeys.all }),
  })
}
