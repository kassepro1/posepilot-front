import { useSearchParams } from 'react-router'
import { ApiError } from '../../../shared/api/ApiError'
import { useArtisans } from '../../../shared/api/artisans'
import { EmptyState } from '../../../shared/ui/EmptyState'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { Loading } from '../../../shared/ui/Loading'
import { PageHeader } from '../../../shared/ui/PageHeader'
import { useInterventions } from '../api'
import { InterventionFilters } from '../components/InterventionFilters'
import { InterventionTable } from '../components/InterventionTable'
import { Pagination } from '../components/Pagination'
import { readListParams, writeListParams } from '../listParams'
import type { InterventionListParams } from '../types'
import { validateDateRange } from '../validation'

export function InterventionListPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const params = readListParams(searchParams)
  // Intervalle invalide : message sous « Au » et aucun appel tant qu'il n'est pas corrigé.
  const rangeError = validateDateRange(params)
  const interventions = useInterventions(params, !rangeError)
  const artisans = useArtisans()
  const navigate = (next: InterventionListParams) => { setSearchParams(writeListParams(next)) }
  const serverError = (field: string) => (interventions.error instanceof ApiError ? interventions.error.fieldError(field) : undefined)
  const filtered = Boolean(params.status || params.artisanId || params.q || params.dateFrom || params.dateTo)

  return (
    <>
      <title>Interventions · PosePilot</title>
      <PageHeader title="Interventions" />
      <InterventionFilters
        params={params}
        artisans={artisans.data ?? []}
        errors={{ q: serverError('q'), dateFrom: serverError('dateFrom'), dateTo: rangeError ?? serverError('dateTo') }}
        onChange={navigate}
      />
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
            <InterventionTable interventions={interventions.data.content} />
          )}
          {interventions.data.totalElements > 0 && <Pagination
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
