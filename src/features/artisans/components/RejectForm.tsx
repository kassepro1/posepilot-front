import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState, type SubmitEvent } from 'react'
import { ApiError } from '../../../shared/api/ApiError'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { StaleVersionNotice } from '../../../shared/ui/StaleVersionNotice'
import { isStaleVersion, STALE_PROFILE, useOnboarding, useProfileBusy, useReloadArtisanProfile } from '../api'
import { validateRejection } from '../validation'

interface Props {
  id: string
  /** `version` de la fiche affichée, lue au moment de l'envoi. */
  version: number
  onClose: () => void
}

/** Refus d'un dossier (E22) : le motif, obligatoire, se saisit dans la page, sous l'en-tête. */
export function RejectForm({ id, version, onClose }: Props) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string>()
  const reject = useOnboarding(id, 'reject')
  const busy = useProfileBusy(id)
  const reload = useReloadArtisanProfile(id)
  const fieldError = error ?? (reject.error instanceof ApiError ? reject.error.fieldError('reason') : undefined)

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return // anti double soumission
    const found = validateRejection(reason)
    setError(found)
    if (found) {
      document.getElementById('reject-reason')?.focus()
      return
    }
    reject.mutate({ version, reason: reason.trim() })
  }

  return (
    <Box component="section" aria-labelledby="reject-title" sx={{ mb: 4, pb: 3, borderBottom: 1, borderColor: 'divider' }}>
      <Typography variant="h2" id="reject-title">Refuser le dossier</Typography>
      <Stack component="form" onSubmit={submit} noValidate spacing={2} sx={{ maxWidth: 560 }}>
        {isStaleVersion(reject.error) ? (
          <StaleVersionNotice onReload={() => { reject.reset(); void reload() }}>{STALE_PROFILE}</StaleVersionNotice>
        ) : (
          reject.isError && !fieldError && <ErrorMessage error={reject.error} />
        )}
        <TextField
          id="reject-reason"
          label="Motif du refus"
          multiline
          minRows={3}
          autoFocus
          value={reason}
          onChange={(event) => { setReason(event.target.value); setError(undefined) }}
          error={Boolean(fieldError)}
          helperText={fieldError ?? 'Communiqué à l’intervenant. De 10 à 500 caractères.'}
          slotProps={{ htmlInput: { required: true, maxLength: 500 } }}
        />
        <Stack direction="row" spacing={1}>
          <Button type="submit" variant="contained" disabled={busy}>{reject.isPending ? 'Envoi…' : 'Confirmer le refus'}</Button>
          <Button onClick={onClose} disabled={busy}>Annuler</Button>
        </Stack>
      </Stack>
    </Box>
  )
}
