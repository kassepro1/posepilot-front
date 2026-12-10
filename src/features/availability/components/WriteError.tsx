import { ApiError } from '../../../shared/api/ApiError'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { StaleVersionNotice } from '../../../shared/ui/StaleVersionNotice'
import { isStaleVersion } from '../api'
import { ConflictNotice } from './ConflictNotice'

/** Refus d'une écriture : version périmée (« Recharger »), conflit avec des rendez-vous, ou le `detail` de l'API. */
export function WriteError({ error, onReload }: { error: Error | null; onReload: () => void }) {
  if (error === null) return null
  if (isStaleVersion(error)) return <StaleVersionNotice onReload={onReload}>Les disponibilités ont été modifiées entre-temps.</StaleVersionNotice>
  if (error instanceof ApiError && error.code === 'UNAVAILABILITY_CONFLICT') return <ConflictNotice error={error} />
  return <ErrorMessage error={error} />
}
