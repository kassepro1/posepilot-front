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
import { localToday, validateDateRange } from '../validation'

/** Espaces personnels : la même liste, préréglée, sans filtre ni création. L'API cloisonne (aucun identifiant envoyé). */
const SPACES = {
  /** Espace client (spec 005) : tri par date de rendez-vous, pas de colonne client. */
  customer: { title: 'Mes interventions', variant: 'oneCustomer', empty: 'Aucune intervention pour le moment.' },
  /** Espace intervenant (spec 006) : rendez-vous à partir d'aujourd'hui (date du navigateur ; l'API tranche). */
  artisan: { title: 'Mes rendez-vous', variant: 'appointments', empty: 'Aucun rendez-vous à venir.' },
} as const

/** Liste des interventions (magasin) ou espace personnel (`space`). */
export function InterventionListPage({ space }: { space?: keyof typeof SPACES }) {
  const mine = space !== undefined
  const [searchParams, setSearchParams] = useSearchParams()
  const read = readListParams(searchParams)
  const params: InterventionListParams = !mine ? read
    : space === 'artisan' ? { page: read.page, sort: 'SCHEDULED_ASC', dateFrom: localToday() }
    : { page: read.page, sort: 'SCHEDULED_ASC' }
  // Intervalle invalide : message sous « Au » et aucun appel tant qu'il n'est pas corrigé.
  const rangeError = validateDateRange(params)
  const interventions = useInterventions(params, !rangeError)
  // Affichage seulement (plan 005 §3, 006) : boutons et filtres suivent les entrées du menu ; l'API décide.
  // Sans l'entrée « Artisans », E6 n'est pas appelé : il répondrait 403 (intervenant sur la liste générale).
  const navigation = useNavigation()
  const artisanFilter = !mine && navigation.some((item) => item.to === '/artisans')
  const artisans = useArtisans(artisanFilter)
  const canCreate = !mine && navigation.some((item) => item.to === '/customers')
  const navigate = (next: InterventionListParams) => { setSearchParams(writeListParams(next)) }
  const serverError = (field: string) => (interventions.error instanceof ApiError ? interventions.error.fieldError(field) : undefined)
  const filtered = Boolean(params.status || params.artisanId || params.customerId || params.q || params.dateFrom || params.dateTo)
  const title = space ? SPACES[space].title : 'Interventions'

  return (
    <>
      <title>{`${title} · PosePilot`}</title>
      <PageHeader title={title}>
        {canCreate && <Button component={RouterLink} to="/interventions/new" variant="contained">Nouvelle intervention</Button>}
      </PageHeader>
      {!mine && (
        <InterventionFilters
          params={params}
          artisans={artisanFilter ? artisans.data ?? [] : undefined}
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
              {space ? SPACES[space].empty
                : filtered ? 'Aucune intervention ne correspond à ces filtres.'
                : 'Aucune intervention pour le moment.'}
            </EmptyState>
          ) : (
            <InterventionTable interventions={interventions.data.content} variant={space ? SPACES[space].variant : 'all'} />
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
