import Box from '@mui/material/Box'
import { formatDateTime, formatSchedule } from '../../../shared/ui/format'
import { TRADE_LABELS } from '../../../shared/ui/labels'
import type { InterventionDetail } from '../types'

const dl = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
  gap: '20px 32px',
  m: 0,
  mt: 1,
  '& dt': { fontSize: '0.8125rem', color: 'text.secondary', mb: 0.25 },
  '& dd': { m: 0 },
}

export function InterventionInfo({ intervention }: { intervention: InterventionDetail }) {
  return (
    <Box component="dl" sx={dl}>
      <div>
        <dt>Client</dt>
        <dd>{intervention.customerName}</dd>
      </div>
      <div>
        <dt>Adresse</dt>
        <dd>{intervention.address}</dd>
      </div>
      <div>
        <dt>Métier</dt>
        <dd>{TRADE_LABELS[intervention.trade]}</dd>
      </div>
      <div>
        <dt>Rendez-vous</dt>
        <dd className="num">
          {intervention.scheduledDate && intervention.slot ? formatSchedule(intervention.scheduledDate, intervention.slot) : <Box component="span" sx={{ color: 'text.disabled' }}>—</Box>}
        </dd>
      </div>
      <div>
        <dt>Artisan</dt>
        <dd>{intervention.artisan?.name ?? 'Aucun artisan'}</dd>
      </div>
      <div>
        <dt>Créée le</dt>
        <dd className="num">{formatDateTime(intervention.createdAt)}</dd>
      </div>
    </Box>
  )
}
