import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { InterventionStatus } from '../../../shared/api/types'
import { ACTION_LABELS } from '../../../shared/ui/labels'

interface Props {
  to: InterventionStatus
  reference: string
  busy: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** Confirmation dans la page, même motif que `QuoteDecision` : rien ne part avant « Confirmer ». */
export function TransitionConfirm({ to, reference, busy, onConfirm, onCancel }: Props) {
  return (
    <Box component="section" aria-labelledby="transition-confirm-title" sx={{ mb: 3, p: 2, border: 1, borderColor: to === 'CANCELLED' ? 'error.main' : 'primary.main', borderRadius: 1 }}>
      <Typography id="transition-confirm-title" sx={{ fontWeight: 600, mb: 0.5 }}>{`Confirmer : ${ACTION_LABELS[to]} ${reference}`}</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {to === 'CANCELLED' ? 'Une intervention annulée ne peut plus être reprise. La décision est définitive.' : 'Le rendez-vous est retiré : l’intervention devra être planifiée de nouveau.'}
      </Typography>
      <Stack direction="row" spacing={1}>
        <Button variant="contained" color={to === 'CANCELLED' ? 'error' : 'primary'} disabled={busy} onClick={onConfirm}>
          {busy ? 'Envoi…' : 'Confirmer'}
        </Button>
        <Button onClick={onCancel} disabled={busy}>Retour</Button>
      </Stack>
    </Box>
  )
}
