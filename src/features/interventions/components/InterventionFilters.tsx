import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'
import type { Artisan } from '../../../shared/api/types'
import { INTERVENTION_STATUSES, type InterventionStatus } from '../../../shared/api/types'
import { STATUS_LABELS } from '../../../shared/ui/labels'
import { Q_MAX_LENGTH } from '../../../shared/ui/urlParams'
import { useSearchText } from '../../../shared/ui/useSearchText'
import type { InterventionListParams } from '../types'

interface Props {
  params: InterventionListParams
  /** Artisans du filtre ; absent : pas de filtre « Artisan » (menu sans l'entrée « Artisans »). */
  artisans?: Artisan[]
  /** Message sous le champ : erreur locale ou erreur de l'API pour ce paramètre. */
  errors: Partial<Record<'q' | 'dateFrom' | 'dateTo', string>>
  /** Un changement de filtre ramène toujours à la première page. */
  onChange: (params: InterventionListParams) => void
}

const errorProps = (message: string | undefined) => ({ error: Boolean(message), helperText: message })

export function InterventionFilters({ params, artisans, errors, onChange }: Props) {
  // La frappe est immédiate dans le champ ; l'URL (donc l'appel) suit 300 ms après la dernière touche.
  const [text, setText] = useSearchText(params.q, (q) => { onChange({ ...params, q, page: 0 }) })

  return (
    <Box
      role="search"
      aria-label="Filtrer les interventions"
      // 5 filtres sur une ligne en desktop, passage à la ligne en mobile
      sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 2.5, '& > *': { flex: '1 1 160px' } }}
    >
      <TextField
        id="filter-q"
        label="Rechercher"
        type="search"
        placeholder="Référence ou client"
        value={text}
        onChange={(e) => { setText(e.target.value) }}
        {...errorProps(errors.q)}
        slotProps={{ htmlInput: { maxLength: Q_MAX_LENGTH } }}
      />
      <TextField
        id="filter-status"
        select
        label="Statut"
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
      </TextField>
      {artisans && (
        <TextField
          id="filter-artisan"
          select
          label="Artisan"
          value={params.artisanId ?? ''}
          onChange={(e) => { onChange({ ...params, artisanId: e.target.value || undefined, page: 0 }) }}
        >
          <option value="">Tous les artisans</option>
          {artisans.map((artisan) => (
            <option key={artisan.id} value={artisan.id}>
              {artisan.name}
            </option>
          ))}
        </TextField>
      )}
      <TextField
        id="filter-from"
        label="Du"
        type="date"
        value={params.dateFrom ?? ''}
        onChange={(e) => { onChange({ ...params, dateFrom: e.target.value || undefined, page: 0 }) }}
        {...errorProps(errors.dateFrom)}
      />
      <TextField
        id="filter-to"
        label="Au"
        type="date"
        value={params.dateTo ?? ''}
        onChange={(e) => { onChange({ ...params, dateTo: e.target.value || undefined, page: 0 }) }}
        {...errorProps(errors.dateTo)}
      />
    </Box>
  )
}
