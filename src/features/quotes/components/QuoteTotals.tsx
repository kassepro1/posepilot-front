import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { formatCents } from '../../../shared/ui/format'
import { VAT_RATE_LABELS } from '../../../shared/ui/labels'
import type { QuoteDetail } from '../types'

interface Props {
  /** Totaux renvoyés par l'API ; `null` tant que le devis n'a jamais été enregistré. */
  quote: Pick<QuoteDetail, 'totalExclTaxCents' | 'totalVatCents' | 'totalInclTaxCents' | 'vatBreakdown'> | null
  /** Des lignes ont changé depuis la réponse : les totaux affichés sont ceux d'avant. */
  stale?: boolean
}

/**
 * Totaux d'un devis, **tels que reçus de l'API** (contrat §7.2) : aucun n'est calculé ici, pas même
 * pendant l'édition. Pour voir les nouveaux totaux, on enregistre (plan 007 §2).
 */
export function QuoteTotals({ quote, stale = false }: Props) {
  return (
    <Box component="section" aria-labelledby="quote-totals-title" sx={{ ml: { md: 'auto' }, width: { xs: '100%', md: 380 }, mt: 3 }}>
      <Stack direction="row" sx={{ alignItems: 'baseline', gap: 1 }}>
        <Typography id="quote-totals-title" variant="h2">Totaux</Typography>
        {stale && quote && <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>Avant modification</Typography>}
      </Stack>
      {quote === null ? (
        <Typography color="text.secondary">Les totaux sont calculés à l’enregistrement.</Typography>
      ) : (
        <Box
          component="dl"
          sx={{
            m: 0,
            display: 'grid',
            gridTemplateColumns: '1fr auto',
            rowGap: 0.75,
            color: stale ? 'text.secondary' : 'text.primary',
            '& dt': { color: 'text.secondary' },
            '& dd': { m: 0, pl: 3, textAlign: 'right' },
            '& .grand': { pt: 1, mt: 0.5, borderTop: 1, borderColor: 'divider', fontWeight: 600, color: stale ? 'text.secondary' : 'text.primary' },
          }}
        >
          <dt>Total HT</dt>
          <dd className="num">{formatCents(quote.totalExclTaxCents)}</dd>
          {quote.vatBreakdown.map((entry) => (
            <Box key={entry.vatRate} sx={{ display: 'contents' }}>
              <dt>{`TVA ${VAT_RATE_LABELS[entry.vatRate]} sur ${formatCents(entry.baseExclTaxCents)}`}</dt>
              <dd className="num">{formatCents(entry.vatCents)}</dd>
            </Box>
          ))}
          <dt>Total TVA</dt>
          <dd className="num">{formatCents(quote.totalVatCents)}</dd>
          <dt className="grand">Total TTC</dt>
          <dd className="num grand">{formatCents(quote.totalInclTaxCents)}</dd>
        </Box>
      )}
      {stale && quote && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
          Enregistrez pour obtenir les totaux recalculés par le serveur.
        </Typography>
      )}
    </Box>
  )
}
