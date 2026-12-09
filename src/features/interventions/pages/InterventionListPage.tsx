import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { Link as RouterLink, useSearchParams } from 'react-router'
import { ApiError } from '../../../shared/api/ApiError'
import { useArtisans } from '../../../shared/api/artisans'
import { useCustomer } from '../../../shared/api/customers'
import { useNavigation } from '../../../shared/auth/me'
import { EmptyState } from '../../../shared/ui/EmptyState'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { Loading } from '../../../shared/ui/Loading'
import { PageHeader } from '../../../shared/ui/PageHeader'
import { Pagination } from '../../../shared/ui/Pagination'
import { useInterventions } from '../api'
import { InterventionFilters } from '../components/InterventionFilters'
import { InterventionTable } from '../components/InterventionTable'
import { readListParams, writeListParams } from '../listParams'
import type { InterventionListParams } from '../types'
import { validateDateRange } from '../validation'

/**
 * Liste des interventions. `mine` : l'espace client (spec 005), même liste préréglée : tri par date de
 * rendez-vous, ni filtres ni création, pas de colonne client. Il n'envoie pas `customerId` : l'API cloisonne.
 */
export function InterventionListPage({ mine = false }: { mine?: boolean }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const read = readListParams(searchParams)
  const params: InterventionListParams = mine ? { page: read.page, sort: 'SCHEDULED_ASC' } : read
  // Intervalle invalide : message sous « Au » et aucun appel tant qu'il n'est pas corrigé.
  const rangeError = validateDateRange(params)
  const interventions = useInterventions(params, !rangeError)
  const artisans = useArtisans(!mine)
  // Affichage seulement (plan 005 §3) : qui a l'entrée « Clients » voit le bouton ; l'API décide de E11.
  const navigation = useNavigation()
  const canCreate = !mine && navigation.some((item) => item.to === '/customers')
  const navigate = (next: InterventionListParams) => { setSearchParams(writeListParams(next)) }
  const serverError = (field: string) => (interventions.error instanceof ApiError ? interventions.error.fieldError(field) : undefined)
  const filtered = Boolean(params.status || params.artisanId || params.customerId || params.q || params.dateFrom || params.dateTo)
  const title = mine ? 'Mes interventions' : 'Interventions'

  return (
    <>
      <title>{`${title} · PosePilot`}</title>
      <PageHeader title={title}>
        {canCreate && <Button component={RouterLink} to="/interventions/new" variant="contained">Nouvelle intervention</Button>}
      </PageHeader>
      {!mine && (
        <InterventionFilters
          params={params}
          artisans={artisans.data ?? []}
          errors={{ q: serverError('q'), dateFrom: serverError('dateFrom'), dateTo: rangeError ?? serverError('dateTo') }}
          onChange={navigate}
        />
      )}
      {params.customerId && <CustomerFilter customerId={params.customerId} onClear={() => { navigate({ ...params, customerId: undefined, page: 0 }) }} />}
      {rangeError ? null : interventions.isPending ? (
        <Loading>Chargement des interventions…</Loading>
      ) : interventions.isError ? (
        <ErrorMessage error={interventions.error} />
      ) : (
        <>
          {interventions.data.content.length === 0 ? (
            <EmptyState>
              {filtered
                ? 'Aucune intervention ne correspond à ces filtres.'
                : 'Aucune intervention pour le moment.'}
            </EmptyState>
          ) : (
            <InterventionTable interventions={interventions.data.content} showCustomer={!mine} />
          )}
          {interventions.data.totalElements > 0 && <Pagination
            unit="intervention"
            page={params.page}
            totalPages={interventions.data.totalPages}
            totalElements={interventions.data.totalElements}
            onPage={(page) => { navigate({ ...params, page }) }}
          />}
        </>
      )}
    </>
  )
}

/** Filtre client venu de l'URL (lien de la fiche client) : visible, et retirable. */
function CustomerFilter({ customerId, onClear }: { customerId: string; onClear: () => void }) {
  const customer = useCustomer(customerId)
  return (
    <Stack direction="row" sx={{ alignItems: 'center', gap: 1, mb: 2 }}>
      <Typography variant="body2">{`Client : ${customer.data?.name ?? `n° ${customerId}`}`}</Typography>
      <Button size="small" onClick={onClear} aria-label="Retirer le filtre client">Retirer le filtre</Button>
    </Stack>
  )
}
