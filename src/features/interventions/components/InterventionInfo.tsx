import { formatDateTime, formatSchedule } from '../../../shared/ui/format'
import { TRADE_LABELS } from '../../../shared/ui/labels'
import type { InterventionDetail } from '../types'

export function InterventionInfo({ intervention }: { intervention: InterventionDetail }) {
  return (
    <dl className="info">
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
          {intervention.scheduledDate && intervention.slot ? formatSchedule(intervention.scheduledDate, intervention.slot) : <span className="absent">—</span>}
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
    </dl>
  )
}
