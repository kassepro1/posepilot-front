import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'
import { useSearchParams } from 'react-router'
import { QUOTE_STATUSES, type QuoteStatus } from '../../../shared/api/types'
import { EmptyState } from '../../../shared/ui/EmptyState'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { QUOTE_STATUS_LABELS } from '../../../shared/ui/labels'
import { Loading } from '../../../shared/ui/Loading'
import { PageHeader } from '../../../shared/ui/PageHeader'
import { Pagination } from '../../../shared/ui/Pagination'
import { useQuotes } from '../api'
import { QuoteTable } from '../components/QuoteTable'
import { readQuoteListParams, writeQuoteListParams } from '../listParams'
import type { QuoteListParams } from '../types'

/**
 * Liste des devis (E25). Côté magasin : filtre par statut (effectif, `EXPIRED` compris) et colonne client.
 * Espace client (`mine`) : la même liste sans filtre ; l'API ne lui renvoie que ses devis.
 */
export function QuotesPage({ mine = false }: { mine?: boolean }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const read = readQuoteListParams(searchParams)
  const params: QuoteListParams = mine ? { page: read.page } : read
  const quotes = useQuotes(params)
  const navigate = (next: QuoteListParams) => { setSearchParams(writeQuoteListParams(next)) }
  const title = mine ? 'Mes devis' : 'Devis'

  return (
    <>
      <title>{`${title} · PosePilot`}</title>
      <PageHeader title={title} />
      {!mine && (
        <Box role="search" aria-label="Filtrer les devis" sx={{ maxWidth: 240, mb: 2.5 }}>
          <TextField
            id="quote-status"
            select
            label="Statut"
            value={params.status ?? ''}
            onChange={(e) => { navigate({ status: (e.target.value || undefined) as QuoteStatus | undefined, page: 0 }) }}
          >
            <option value="">Tous les statuts</option>
            {QUOTE_STATUSES.map((status) => <option key={status} value={status}>{QUOTE_STATUS_LABELS[status]}</option>)}
          </TextField>
        </Box>
      )}
      {quotes.isPending ? (
        <Loading>Chargement des devis…</Loading>
      ) : quotes.isError ? (
        <ErrorMessage error={quotes.error} />
      ) : (
        <>
          {quotes.data.content.length === 0 ? (
            <EmptyState>
              {mine ? 'Aucun devis pour le moment.'
                : params.status ? 'Aucun devis avec ce statut.'
                : 'Aucun devis pour le moment. Un devis se crée depuis le détail d’une intervention.'}
            </EmptyState>
          ) : (
            <QuoteTable quotes={quotes.data.content} withCustomer={!mine} />
          )}
          {quotes.data.totalElements > 0 && (
            <Pagination
              unit="devis"
              units="devis"
              page={params.page}
              totalPages={quotes.data.totalPages}
              totalElements={quotes.data.totalElements}
              onPage={(page) => { navigate({ ...params, page }) }}
            />
          )}
        </>
      )}
    </>
  )
}
