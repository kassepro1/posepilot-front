import { Link } from 'react-router'
import { StatusBadge } from '../../../shared/ui/StatusBadge'
import { formatSchedule } from '../../../shared/ui/format'
import { TRADE_LABELS } from '../../../shared/ui/labels'
import type { InterventionSummary } from '../types'

/** La ligne entière mène au détail (le lien de la référence couvre la ligne) ; aucune action par ligne. */
export function InterventionTable({ interventions }: { interventions: InterventionSummary[] }) {
  return (
    <div className="table-scroll">
      <table className="table table-linked">
        <thead>
          <tr>
            <th scope="col">Référence</th>
            <th scope="col">Client</th>
            <th scope="col">Métier</th>
            <th scope="col">Statut</th>
            <th scope="col">Rendez-vous</th>
            <th scope="col">Artisan</th>
          </tr>
        </thead>
        <tbody>
          {interventions.map((intervention) => (
            <tr key={intervention.id}>
              <td className="num">
                <Link to={`/interventions/${String(intervention.id)}`} className="row-link">
                  {intervention.reference}
                </Link>
              </td>
              <td>{intervention.customerName}</td>
              <td>{TRADE_LABELS[intervention.trade]}</td>
              <td>
                <StatusBadge status={intervention.status} />
              </td>
              <td className="num">{intervention.scheduledDate && intervention.slot ? formatSchedule(intervention.scheduledDate, intervention.slot) : <Absent />}</td>
              <td>{intervention.artisan?.name ?? <Absent />}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const Absent = () => <span className="absent">—</span>
