import { useQuery } from '@tanstack/react-query'
import { api } from './client'
import type { Artisan, OnboardingStatus } from './types'

// E6 sert à deux features (filtre de la liste des interventions, écran artisans) : il vit ici.
export const artisanKeys = {
  all: ['artisans'] as const,
  lists: ['artisans', 'list'] as const,
  profile: (id: string) => ['artisans', 'profile', id] as const,
}

/**
 * `enabled: false` : pas d'appel (le menu n'a pas l'entrée « Artisans » : E6 répondrait `403`).
 * `onboardingStatus` (spec 006) : filtre de E6, valeur de l'enum ou rien.
 */
export function useArtisans(enabled = true, onboardingStatus?: OnboardingStatus) {
  const query = onboardingStatus ? `?${new URLSearchParams({ onboardingStatus }).toString()}` : ''
  return useQuery({
    queryKey: [...artisanKeys.lists, onboardingStatus ?? null],
    queryFn: () => api.get<Artisan[]>(`/api/v1/artisans${query}`),
    enabled,
  })
}
