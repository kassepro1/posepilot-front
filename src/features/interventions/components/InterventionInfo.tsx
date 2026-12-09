import Box from '@mui/material/Box'
import Link from '@mui/material/Link'
import { Link as RouterLink } from 'react-router'
import { Absent } from '../../../shared/ui/Absent'
import { descriptionListSx } from '../../../shared/ui/descriptionList'
import { formatDateTime, formatSchedule } from '../../../shared/ui/format'
import { TRADE_LABELS } from '../../../shared/ui/labels'
import type { InterventionDetail } from '../types'

interface Props {
  intervention: InterventionDetail
  /** Le nom du client mène à sa fiche (navigation qui contient « Clients ») ; sinon c'est du texte. */
  customerLink: boolean
}

export function InterventionInfo({ intervention, customerLink }: Props) {
  return (
    <Box component="dl" sx={descriptionListSx}>
      <div>
        <dt>Client</dt>
        <dd>
          {customerLink ? (
            <Link component={RouterLink} to={`/customers/${String(intervention.customerId)}`}>{intervention.customerName}</Link>
          ) : (
            intervention.customerName
          )}
        </dd>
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
          {intervention.scheduledDate && intervention.slot ? formatSchedule(intervention.scheduledDate, intervention.slot) : <Absent />}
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
