import { useQuery } from '@tanstack/react-query'
import { api } from './client'
import type { Artisan } from './types'

// E6 sert à deux features (filtre de la liste des interventions, écran artisans) : il vit ici.
export const artisanKeys = { all: ['artisans'] as const }

export function useArtisans() {
  return useQuery({
    queryKey: artisanKeys.all,
    queryFn: () => api.get<Artisan[]>('/api/v1/artisans'),
  })
}
