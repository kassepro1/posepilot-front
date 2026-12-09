import { useEffect, useEffectEvent, useState } from 'react'
import type { Artisan } from '../../../shared/api/types'
import { INTERVENTION_STATUSES, type InterventionStatus } from '../../../shared/api/types'
import { Field } from '../../../shared/ui/Field'
import { STATUS_LABELS } from '../../../shared/ui/labels'
import { useDebouncedValue } from '../../../shared/ui/useDebouncedValue'
import { normalizeQuery, Q_MAX_LENGTH } from '../listParams'
import type { InterventionListParams } from '../types'

interface Props {
  params: InterventionListParams
  artisans: Artisan[]
  /** Message sous le champ : erreur locale ou erreur de l'API pour ce paramètre. */
  errors: Partial<Record<'q' | 'dateFrom' | 'dateTo', string>>
  /** Un changement de filtre ramène toujours à la première page. */
  onChange: (params: InterventionListParams) => void
}

export function InterventionFilters({ params, artisans, errors, onChange }: Props) {
  // La frappe est immédiate dans le champ ; l'URL (donc l'appel) suit 300 ms après la dernière touche.
  const [text, setText] = useState(params.q ?? '')
  const [urlQuery, setUrlQuery] = useState(params.q)
  if (params.q !== urlQuery) {
    // q a changé par ailleurs (retour arrière) : le champ se resynchronise.
    setUrlQuery(params.q)
    if (normalizeQuery(text) !== params.q) setText(params.q ?? '')
  }
  const debouncedText = useDebouncedValue(text, 300)
  const applySearch = useEffectEvent((value: string) => {
    const q = normalizeQuery(value)
    if (q !== params.q) onChange({ ...params, q, page: 0 })
  })
  useEffect(() => { applySearch(debouncedText) }, [debouncedText])

  return (
    <div className="filters" role="search" aria-label="Filtrer les interventions">
      <Field id="filter-q" label="Rechercher" error={errors.q}>
        {(control) => (
          <input
            {...control}
            type="search"
            maxLength={Q_MAX_LENGTH}
            placeholder="Référence ou client"
            value={text}
            onChange={(e) => { setText(e.target.value) }}
          />
        )}
      </Field>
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
      <Field id="filter-from" label="Du" error={errors.dateFrom}>
        {(control) => (
          <input
            {...control}
            type="date"
            value={params.dateFrom ?? ''}
            onChange={(e) => { onChange({ ...params, dateFrom: e.target.value || undefined, page: 0 }) }}
          />
        )}
      </Field>
      <Field id="filter-to" label="Au" error={errors.dateTo}>
        {(control) => (
          <input
            {...control}
            type="date"
            value={params.dateTo ?? ''}
            onChange={(e) => { onChange({ ...params, dateTo: e.target.value || undefined, page: 0 }) }}
          />
        )}
      </Field>
    </div>
  )
}
