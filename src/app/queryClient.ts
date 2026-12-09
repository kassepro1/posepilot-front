import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '../shared/api/ApiError'

/** Une réponse de l'API (4xx, 5xx) ne se retente pas ; une panne réseau, deux fois. */
export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: (failureCount, error) => !(error instanceof ApiError && error.status > 0) && failureCount < 2,
        refetchOnWindowFocus: false,
      },
    },
  })
}
