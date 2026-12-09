import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState, type SubmitEvent } from 'react'
import { ApiError } from '../../../shared/api/ApiError'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { useClaimInvitation } from '../api'
import { validateClaim } from '../validation'

/**
 * Lier son compte à sa fiche (E24). Le code ne vit que dans l'état local de ce formulaire : jamais
 * d'URL, de stockage ni de cache TanStack ; il disparaît avec le formulaire.
 */
export function ClaimInvitationForm() {
  const [code, setCode] = useState('')
  const [error, setError] = useState<string>()
  const claim = useClaimInvitation(code)
  const serverError = claim.error instanceof ApiError ? claim.error : undefined
  // INVITATION_INVALID vise le code (contrat §3.2) : son detail s'affiche sous le champ.
  const invalid = serverError?.code === 'INVITATION_INVALID'
  const fieldError = error ?? serverError?.fieldError('invitationCode') ?? (invalid ? serverError.detail : undefined)

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (claim.isPending) return // anti double soumission
    const found = validateClaim(code)
    setError(found)
    if (found) {
      document.getElementById('invitation-code')?.focus()
      return
    }
    claim.mutate()
  }

  return (
    <Box component="section" aria-labelledby="claim-title" sx={{ maxWidth: 460 }}>
      <Typography variant="h2" id="claim-title">Lier mon compte</Typography>
      <Typography sx={{ color: 'text.secondary', mb: 2.5 }}>
        Votre compte n’est pas encore relié à une fiche d’intervenant. Saisissez le code d’invitation remis par le magasin.
      </Typography>
      <Stack component="form" onSubmit={submit} noValidate spacing={2}>
        {claim.isError && !fieldError && <ErrorMessage error={claim.error} />}
        <TextField
          id="invitation-code"
          label="Code d’invitation"
          value={code}
          onChange={(event) => { setCode(event.target.value); setError(undefined) }}
          error={Boolean(fieldError)}
          helperText={fieldError}
          autoComplete="off"
          slotProps={{ htmlInput: { required: true, maxLength: 64, spellCheck: false, autoCapitalize: 'characters', className: 'num' } }}
        />
        <div>
          <Button type="submit" variant="contained" disabled={claim.isPending}>{claim.isPending ? 'Liaison…' : 'Lier mon compte'}</Button>
        </div>
      </Stack>
    </Box>
  )
}
