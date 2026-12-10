import Box from '@mui/material/Box'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import { Link as RouterLink, useNavigate, useParams } from 'react-router'
import { ApiError } from '../../../shared/api/ApiError'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { Loading } from '../../../shared/ui/Loading'
import { PageHeader } from '../../../shared/ui/PageHeader'
import { useCreateQuote, useQuotedIntervention } from '../api'
import { QuoteLinesEditor } from '../components/QuoteLinesEditor'

/**
 * Nouveau devis pour une intervention (E27). Proposé selon la navigation (« Devis ») : c'est l'API qui
 * refuse une intervention qui ne s'y prête pas (`409`), et la saisie est conservée.
 */
export function NewQuotePage() {
  const { id = '' } = useParams()
  const intervention = useQuotedIntervention(id)
  const create = useCreateQuote(id)
  const navigate = useNavigate()
  const fieldErrors = create.error instanceof ApiError && create.error.errors.length > 0

  return (
    <>
      <title>Nouveau devis · PosePilot</title>
      <Link component={RouterLink} to={`/interventions/${id}`} variant="body2" underline="hover" sx={{ display: 'inline-block', mb: 1.5 }}>
        ← {intervention.data?.reference ?? 'Intervention'}
      </Link>
      <PageHeader title="Nouveau devis" />
      {intervention.isPending ? (
        <Loading>Chargement de l’intervention…</Loading>
      ) : intervention.isError ? (
        <ErrorMessage error={intervention.error} />
      ) : (
        <>
          <Typography color="text.secondary" className="num" sx={{ mt: -1.5, mb: 3 }}>
            {`${intervention.data.reference} · ${intervention.data.customerName}`}
          </Typography>
          {create.isError && !fieldErrors && <ErrorMessage error={create.error} />}
          <Box component="section" aria-labelledby="quote-lines-title">
            <Typography variant="h2" id="quote-lines-title">Lignes</Typography>
            <QuoteLinesEditor
              submitLabel="Créer le brouillon"
              pendingLabel="Création…"
              pending={create.isPending}
              busy={create.isPending}
              serverError={create.error}
              onSubmit={(lines) => {
                create.mutate(lines, { onSuccess: (quote) => { void navigate(`/quotes/${String(quote.id)}`, { replace: true }) } })
              }}
            />
          </Box>
        </>
      )}
    </>
  )
}
