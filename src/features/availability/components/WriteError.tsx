import Alert from '@mui/material/Alert'
import AlertTitle from '@mui/material/AlertTitle'
import { ApiError } from '../../../shared/api/ApiError'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { PROBLEM_CODE_LABELS } from '../../../shared/ui/labels'
import { StaleVersionNotice } from '../../../shared/ui/StaleVersionNotice'
import { isStaleVersion } from '../api'
import { ConflictNotice } from './ConflictNotice'

/**
 * Refus d'une écriture : version périmée (« Recharger »), conflit avec des rendez-vous, limite d'absences atteinte
 * (titre et `detail`, rien à forcer), ou le `detail` de l'API.
 */
export function WriteError({ error, onReload }: { error: Error | null; onReload: () => void }) {
  if (error === null) return null
  if (isStaleVersion(error)) return <StaleVersionNotice onReload={onReload}>Les disponibilités ont été modifiées entre-temps.</StaleVersionNotice>
  if (error instanceof ApiError && error.code === 'UNAVAILABILITY_CONFLICT') return <ConflictNotice error={error} />
  if (error instanceof ApiError && error.code === 'UNAVAILABILITY_LIMIT_REACHED') {
    return (
      <Alert severity="error" sx={{ mb: 3 }}>
        <AlertTitle>{PROBLEM_CODE_LABELS.UNAVAILABILITY_LIMIT_REACHED}</AlertTitle>
        {error.detail}
      </Alert>
    )
  }
  return <ErrorMessage error={error} />
}
