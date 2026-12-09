import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'
import { useSearchParams } from 'react-router'
import { ApiError } from '../../../shared/api/ApiError'
import { EmptyState } from '../../../shared/ui/EmptyState'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { Loading } from '../../../shared/ui/Loading'
import { PageHeader } from '../../../shared/ui/PageHeader'
import { Pagination } from '../../../shared/ui/Pagination'
import { Q_MAX_LENGTH } from '../../../shared/ui/urlParams'
import { useSearchText } from '../../../shared/ui/useSearchText'
import { useCustomers } from '../api'
import { CustomerForm } from '../components/CustomerForm'
import { CustomerTable } from '../components/CustomerTable'
import { readCustomerListParams, writeCustomerListParams } from '../listParams'
import type { CustomerListParams } from '../types'

export function CustomersPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const params = readCustomerListParams(searchParams)
  const navigate = (next: CustomerListParams) => { setSearchParams(writeCustomerListParams(next)) }
  const customers = useCustomers(params.q, params.page)
  // La frappe est immédiate dans le champ ; l'URL (donc l'appel) suit 300 ms après la dernière touche.
  const [text, setText] = useSearchText(params.q, (q) => { navigate({ q, page: 0 }) })
  const qError = customers.error instanceof ApiError ? customers.error.fieldError('q') : undefined

  return (
    <>
      <title>Clients · PosePilot</title>
      <PageHeader title="Clients" />
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) 300px' }, gap: { xs: 4, md: 6 }, alignItems: 'start' }}>
        <section aria-label="Liste des clients">
          <Box role="search" aria-label="Filtrer les clients" sx={{ maxWidth: 360, mb: 2.5 }}>
            <TextField
              id="customer-q"
              label="Rechercher"
              type="search"
              placeholder="Nom ou e-mail"
              value={text}
              onChange={(e) => { setText(e.target.value) }}
              error={Boolean(qError)}
              helperText={qError}
              slotProps={{ htmlInput: { maxLength: Q_MAX_LENGTH } }}
            />
          </Box>
          {customers.isPending ? (
            <Loading>Chargement des clients…</Loading>
          ) : customers.isError ? (
            <ErrorMessage error={customers.error} />
          ) : (
            <>
              {customers.data.content.length === 0 ? (
                <EmptyState>{params.q ? 'Aucun client ne correspond à cette recherche.' : 'Aucun client.'}</EmptyState>
              ) : (
                <CustomerTable customers={customers.data.content} />
              )}
              {customers.data.totalElements > 0 && (
                <Pagination
                  unit="client"
                  page={params.page}
                  totalPages={customers.data.totalPages}
                  totalElements={customers.data.totalElements}
                  onPage={(page) => { navigate({ ...params, page }) }}
                />
              )}
            </>
          )}
        </section>
        <CustomerForm title="Nouveau client" />
      </Box>
    </>
  )
}
