import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { Link as RouterLink } from 'react-router'
import { QuoteStatusBadge } from '../../../shared/ui/QuoteStatusBadge'
import type { InterventionDetail } from '../types'

interface Props {
  intervention: InterventionDetail
  /** « Créer un devis » : navigation qui contient « Devis » (affichage ; l'API refuse si l'intervention ne s'y prête pas). */
  canCreate: boolean
  /** Le numéro mène au devis si la navigation a une liste de devis (« Devis », « Mes devis ») ; sinon c'est du texte. */
  quoteLink: boolean
}

/**
 * Bloc « Devis » du détail (spec 007) : le devis que l'API associe à l'intervention (`quote`), et le motif quand
 * la planification n'est pas proposée. Rien n'est déduit du statut du devis : seul `schedulable` compte.
 */
export function InterventionQuote({ intervention, canCreate, quoteLink }: Props) {
  const { quote } = intervention
  // SCHEDULED est permis par les transitions mais l'API dit « pas planifiable » (contrat §1, `schedulable`).
  // Le motif n'est pas dans la réponse : le front ne le devine pas (un refus de l'API, lui, porte son `detail`).
  const waitingForQuote = !intervention.schedulable && intervention.allowedTransitions.includes('SCHEDULED')
  return (
    <Box component="section" aria-labelledby="intervention-quote-title" sx={{ mt: 4, pt: 3, borderTop: 1, borderColor: 'divider' }}>
      <Stack direction="row" sx={{ alignItems: 'baseline', justifyContent: 'space-between', gap: 2 }}>
        <Typography variant="h2" id="intervention-quote-title">Devis</Typography>
        {canCreate && (
          <Button component={RouterLink} to={`/interventions/${String(intervention.id)}/quotes/new`} variant={waitingForQuote ? 'contained' : 'outlined'} size="small">
            Créer un devis
          </Button>
        )}
      </Stack>
      {quote ? (
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          {quoteLink ? (
            <Link component={RouterLink} to={`/quotes/${String(quote.id)}`} className="num" sx={{ fontWeight: 500 }}>{quote.number}</Link>
          ) : (
            <Typography component="span" className="num" sx={{ fontWeight: 500 }}>{quote.number}</Typography>
          )}
          <QuoteStatusBadge status={quote.status} />
        </Stack>
      ) : (
        <Typography color="text.secondary">Aucun devis</Typography>
      )}
      {waitingForQuote && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
          Planification indisponible pour le moment.
        </Typography>
      )}
    </Box>
  )
}
