import type { Artisan } from '../../../shared/api/types'
import { INTERVENTION_STATUSES, type InterventionStatus } from '../../../shared/api/types'
import { STATUS_LABELS } from '../../../shared/ui/labels'
import type { InterventionListParams } from '../types'

interface Props {
  params: InterventionListParams
  artisans: Artisan[]
  /** Un changement de filtre ramène toujours à la première page. */
  onChange: (params: InterventionListParams) => void
}

export function InterventionFilters({ params, artisans, onChange }: Props) {
  return (
    <div className="filters" role="search" aria-label="Filtrer les interventions">
      <div className="field">
        <label htmlFor="filter-status">Statut</label>
        <select
          id="filter-status"
          value={params.status ?? ''}
          onChange={(e) => {
            onChange({ ...params, status: (e.target.value || undefined) as InterventionStatus | undefined, page: 0 })
          }}
        >
          <option value="">Tous les statuts</option>
          {INTERVENTION_STATUSES.map((status) => (
            <option key={status} value={status}>
              {STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="filter-artisan">Artisan</label>
        <select
          id="filter-artisan"
          value={params.artisanId ?? ''}
          onChange={(e) => {
            onChange({ ...params, artisanId: e.target.value || undefined, page: 0 })
          }}
        >
          <option value="">Tous les artisans</option>
          {artisans.map((artisan) => (
            <option key={artisan.id} value={artisan.id}>
              {artisan.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
