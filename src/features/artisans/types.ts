import type { Trade } from '../../shared/api/types'

/** Corps de E7. `Artisan` est dans shared/api/types.ts : il sert aux deux features. */
export interface NewArtisan {
  name: string
  trade: Trade | ''
  phone: string
}
