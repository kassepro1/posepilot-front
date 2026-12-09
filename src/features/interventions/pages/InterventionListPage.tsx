import { useSearchParams } from 'react-router'
import { useArtisans } from '../../../shared/api/artisans'
import { EmptyState } from '../../../shared/ui/EmptyState'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { Loading } from '../../../shared/ui/Loading'
import { useInterventions } from '../api'
import { InterventionFilters } from '../components/InterventionFilters'
import { InterventionTable } from '../components/InterventionTable'
import { Pagination } from '../components/Pagination'
import { readListParams, writeListParams } from '../listParams'
import type { InterventionListParams } from '../types'

export function InterventionListPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const params = readListParams(searchParams)
  const interventions = useInterventions(params)
  const artisans = useArtisans()
  const navigate = (next: InterventionListParams) => { setSearchParams(writeListParams(next)) }

  return (
    <>
      <title>Interventions · PosePilot</title>
      <header className="page-header">
        <h1>Interventions</h1>
      </header>
      <InterventionFilters params={params} artisans={artisans.data ?? []} onChange={navigate} />
      {interventions.isPending ? (
        <Loading>Chargement des interventions…</Loading>
      ) : interventions.isError ? (
        <ErrorMessage error={interventions.error} />
      ) : (
        <>
          {interventions.data.content.length === 0 ? (
            <EmptyState>
              {params.status || params.artisanId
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
