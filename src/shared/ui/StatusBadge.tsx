import type { InterventionStatus } from '../api/types'
import { STATUS_LABELS } from './labels'

/** Le statut passe toujours par son libellé ; la couleur ne fait que le doubler. */
export function StatusBadge({ status }: { status: InterventionStatus }) {
  return (
    <span className="badge" data-status={status}>
      {STATUS_LABELS[status]}
    </span>
  )
}
