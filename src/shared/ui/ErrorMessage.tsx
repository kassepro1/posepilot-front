import Alert from '@mui/material/Alert'
import { ApiError, GENERIC_ERROR } from '../api/ApiError'

/** Affiche le `detail` de l'API tel quel, sinon un message générique : jamais une trace brute. */
export function ErrorMessage({ error }: { error: unknown }) {
  return (
    <Alert severity="error" sx={{ mb: 3 }}>
      {error instanceof ApiError ? error.detail : GENERIC_ERROR}
    </Alert>
  )
}
