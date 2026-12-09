import { EmptyState } from '../../../shared/ui/EmptyState'
import { StatusBadge } from '../../../shared/ui/StatusBadge'
import { formatDateTime } from '../../../shared/ui/format'
import type { HistoryEntry } from '../types'

/** Dans l'ordre reçu de l'API (trié par date croissante). */
export function InterventionHistory({ history }: { history: HistoryEntry[] }) {
  return (
    <section aria-labelledby="history-title" className="section">
      <h2 id="history-title">Historique</h2>
      {history.length === 0 ? (
        <EmptyState>Aucun changement de statut pour l’instant.</EmptyState>
      ) : (
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Depuis</th>
                <th scope="col">Vers</th>
              </tr>
            </thead>
            <tbody>
              {history.map((entry) => (
                <tr key={`${entry.at}-${entry.to}`}>
                  <td className="num">{formatDateTime(entry.at)}</td>
                  <td><StatusBadge status={entry.from} /></td>
                  <td><StatusBadge status={entry.to} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
