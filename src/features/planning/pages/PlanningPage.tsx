import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useSearchParams } from 'react-router'
import { TRADES, type Trade } from '../../../shared/api/types'
import { EmptyState } from '../../../shared/ui/EmptyState'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { formatWeek } from '../../../shared/ui/format'
import { TRADE_LABELS } from '../../../shared/ui/labels'
import { Loading } from '../../../shared/ui/Loading'
import { PageHeader } from '../../../shared/ui/PageHeader'
import { usePlanning } from '../api'
import { PlanningLegend } from '../components/PlanningLegend'
import { PlanningTable } from '../components/PlanningTable'
import { readPlanningParams, shiftWeek, writePlanningParams } from '../planningParams'
import type { PlanningParams } from '../types'

/**
 * « Planning » (magasin) et « Mon planning » (`mine`, intervenant) : E40 en lecture. La semaine se choisit par
 * l'URL (`weekStart`, un lundi) ; sans paramètre, l'API prend la semaine d'aujourd'hui. Le filtre « Métier » n'est
 * proposé qu'au magasin : l'API ignore `trade` pour un intervenant, l'écran ne l'envoie pas.
 */
export function PlanningPage({ mine = false }: { mine?: boolean }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const read = readPlanningParams(searchParams)
  const params: PlanningParams = mine ? { weekStart: read.weekStart } : read
  const planning = usePlanning(params)
  const title = mine ? 'Mon planning' : 'Planning'
  const navigate = (next: PlanningParams) => { setSearchParams(writePlanningParams(next)) }
  // La semaine affichée : celle de l'URL, sinon celle que l'API a choisie.
  const shown = params.weekStart ?? planning.data?.weekStart
  const week = planning.data ? formatWeek(planning.data.weekStart, planning.data.days.at(-1) ?? planning.data.weekStart) : null

  return (
    <>
      <title>{`${title} · PosePilot`}</title>
      <PageHeader title={title} />
      <Stack direction={{ xs: 'column', md: 'row' }} sx={{ alignItems: { md: 'center' }, justifyContent: 'space-between', gap: 2, mb: 2.5 }}>
        <Typography component="p" sx={{ fontWeight: 600, minHeight: 24 }}>{week && `Semaine ${week}`}</Typography>
        <Stack direction="row" sx={{ flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}>
          <Stack direction="row" spacing={1}>
            <Button variant="outlined" size="small" disabled={!shown} onClick={() => { if (shown) navigate({ ...params, weekStart: shiftWeek(shown, -1) }) }}>Semaine précédente</Button>
            <Button variant="outlined" size="small" onClick={() => { navigate({ ...params, weekStart: undefined }) }}>Cette semaine</Button>
            <Button variant="outlined" size="small" disabled={!shown} onClick={() => { if (shown) navigate({ ...params, weekStart: shiftWeek(shown, 1) }) }}>Semaine suivante</Button>
          </Stack>
          {!mine && (
            <TextField
              select
              label="Métier"
              value={params.trade ?? ''}
              onChange={(e) => { navigate({ ...params, trade: TRADES.find((trade) => trade === e.target.value) satisfies Trade | undefined }) }}
              sx={{ width: 200 }}
            >
              <option value="">Tous les métiers</option>
              {TRADES.map((trade) => <option key={trade} value={trade}>{TRADE_LABELS[trade]}</option>)}
            </TextField>
          )}
        </Stack>
      </Stack>
      {planning.isPending ? (
        <Loading>Chargement du planning…</Loading>
      ) : planning.isError ? (
        <ErrorMessage error={planning.error} />
      ) : planning.data.artisans.length === 0 ? (
        <EmptyState>Aucun intervenant.</EmptyState>
      ) : (
        <>
          <PlanningTable planning={planning.data} label={`Planning, semaine ${week ?? ''}`} />
          <PlanningLegend />
        </>
      )}
    </>
  )
}
