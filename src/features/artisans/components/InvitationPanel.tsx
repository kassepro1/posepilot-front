import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { formatDateTime } from '../../../shared/ui/format'
import type { Invitation } from '../types'

/**
 * Code d'invitation (E23), montré une seule fois. Il n'existe que dans les props de ce composant : ni
 * cache des requêtes, ni stockage, ni URL ; quitter la page le fait disparaître.
 */
export function InvitationPanel({ invitation }: { invitation: Invitation }) {
  const [copyStatus, setCopyStatus] = useState('')
  const copy = () => {
    const failed = () => { setCopyStatus('Copie impossible : sélectionnez le code pour le copier.') }
    try {
      // `navigator.clipboard` n'existe qu'en contexte sécurisé (HTTPS ou localhost) : absent, l'appel lève.
      navigator.clipboard.writeText(invitation.invitationCode).then(() => { setCopyStatus('Code copié.') }, failed)
    } catch {
      failed()
    }
  }

  return (
    <Box component="section" aria-labelledby="invitation-title" sx={{ mb: 4, p: 2.5, border: 1, borderColor: 'primary.main', borderRadius: 1 }}>
      <Typography variant="h2" id="invitation-title" sx={{ mb: 1 }}>Code d’invitation</Typography>
      <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 2, mb: 1.5 }}>
        <Typography
          component="code"
          sx={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', fontSize: '1.25rem', fontWeight: 600, letterSpacing: '0.06em', userSelect: 'all', color: 'primary.dark' }}
        >
          {invitation.invitationCode}
        </Typography>
        <Button variant="outlined" size="small" onClick={copy}>Copier le code</Button>
        <Typography role="status" variant="body2" sx={{ color: 'text.secondary' }}>{copyStatus}</Typography>
      </Stack>
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>{`Valable jusqu’au ${formatDateTime(invitation.expiresAt)}.`}</Typography>
      <Typography variant="body2" sx={{ fontWeight: 600, mt: 0.5 }}>
        Ce code ne s’affichera qu’une fois. Remettez-le à l’intervenant : il le saisira dans « Mon profil ».
      </Typography>
    </Box>
  )
}
