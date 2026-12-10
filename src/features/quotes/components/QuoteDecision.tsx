import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { formatCents } from '../../../shared/ui/format'

interface Props {
  decision: 'ACCEPT' | 'REFUSE'
  number: string
  /** `totalInclTaxCents` de la réponse de l'API. */
  totalInclTaxCents: number
  pending: boolean
  busy: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** Confirmation d'une décision, dans la page (pas de fenêtre de dialogue) : rien ne part avant « Confirmer ». */
export function QuoteDecision({ decision, number, totalInclTaxCents, pending, busy, onConfirm, onCancel }: Props) {
  const title = `${decision === 'ACCEPT' ? 'Confirmer l’acceptation' : 'Confirmer le refus'} du devis ${number} de ${formatCents(totalInclTaxCents)}`
  return (
    <Box component="section" aria-labelledby="quote-decision-title" sx={{ mb: 3, p: 2, border: 1, borderColor: decision === 'ACCEPT' ? 'primary.main' : 'error.main', borderRadius: 1 }}>
      <Typography id="quote-decision-title" sx={{ fontWeight: 600, mb: 0.5 }}>{title}</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {decision === 'ACCEPT' ? 'Une fois accepté, le devis permet de planifier l’intervention. La décision est définitive.' : 'Un devis refusé ne peut plus être accepté. La décision est définitive.'}
      </Typography>
      <Stack direction="row" spacing={1}>
        <Button variant="contained" color={decision === 'ACCEPT' ? 'primary' : 'error'} disabled={busy} onClick={onConfirm}>
          {pending ? 'Envoi…' : 'Confirmer'}
        </Button>
        <Button onClick={onCancel} disabled={busy}>Annuler</Button>
      </Stack>
    </Box>
  )
}
