import Link from '@mui/material/Link'
import { Link as RouterLink } from 'react-router'
import { EmptyState } from '../../../shared/ui/EmptyState'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { Loading } from '../../../shared/ui/Loading'
import { useInterventions } from '../api'
import { InterventionTable } from './InterventionTable'

/** Interventions d'un client (E1 avec `customerId`), pour sa fiche : la première page, puis un lien vers la liste filtrée. */
export function CustomerInterventions({ customerId }: { customerId: number }) {
  const id = String(customerId)
  const interventions = useInterventions({ customerId: id, page: 0 })
  if (interventions.isPending) return <Loading>Chargement des interventions…</Loading>
  if (interventions.isError) return <ErrorMessage error={interventions.error} />
  const { content, totalElements, totalPages } = interventions.data
  if (content.length === 0) return <EmptyState>Aucune intervention pour ce client.</EmptyState>
  return (
    <>
      <InterventionTable interventions={content} variant="oneCustomer" />
      {totalPages > 1 && (
        <Link component={RouterLink} to={`/interventions?customerId=${id}`} variant="body2" sx={{ display: 'inline-block', mt: 2 }}>
          {`Voir les ${String(totalElements)} interventions`}
        </Link>
      )}
    </>
  )
}
