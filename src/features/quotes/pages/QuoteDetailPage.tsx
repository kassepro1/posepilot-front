import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useState, type ReactNode } from 'react'
import { Link as RouterLink, useParams } from 'react-router'
import { ApiError } from '../../../shared/api/ApiError'
import type { QuoteAction } from '../../../shared/api/types'
import { useNavigation } from '../../../shared/auth/me'
import { descriptionListSx } from '../../../shared/ui/descriptionList'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { formatDate, formatDateTime } from '../../../shared/ui/format'
import { QUOTE_ACTION_LABELS } from '../../../shared/ui/labels'
import { Loading } from '../../../shared/ui/Loading'
import { PageHeader } from '../../../shared/ui/PageHeader'
import { QuoteStatusBadge } from '../../../shared/ui/QuoteStatusBadge'
import { StaleVersionNotice } from '../../../shared/ui/StaleVersionNotice'
import { isStaleVersion, STALE_QUOTE, useQuote, useQuoteBusy, useQuoteWrite, useReloadQuote } from '../api'
import { QuoteDecision } from '../components/QuoteDecision'
import { QuoteLinesEditor } from '../components/QuoteLinesEditor'
import { QuoteLinesTable } from '../components/QuoteLinesTable'
import { QuoteTotals } from '../components/QuoteTotals'

type Decision = 'ACCEPT' | 'REFUSE'

/**
 * Détail d'un devis, pour le magasin comme pour le client : la même page. Ce qui diffère vient de
 * `allowedActions` (E26), jamais d'un rôle : édition si `EDIT`, un bouton par autre action reçue.
 */
export function QuoteDetailPage() {
  const { id = '' } = useParams()
  const quote = useQuote(id)
  const write = useQuoteWrite(id)
  const busy = useQuoteBusy(id)
  const reload = useReloadQuote(id)
  const [deciding, setDeciding] = useState<Decision | null>(null)
  const [dirty, setDirty] = useState(false)

  if (quote.isPending) return <Page><Loading>Chargement du devis…</Loading></Page>
  if (quote.isError) return <Page><ErrorMessage error={quote.error} /></Page>

  const { data } = quote
  const can = (action: QuoteAction) => data.allowedActions.includes(action)
  // États d'écran dérivés de la réponse de l'API (leçon L3) : une action retirée ferme sa confirmation.
  const decision = deciding !== null && can(deciding) ? deciding : null
  const editing = can('EDIT')
  const actions = data.allowedActions.filter((action) => action !== 'EDIT')
  const error = write.error
  const fieldErrors = error instanceof ApiError && error.errors.length > 0

  const run = (action: QuoteAction) => {
    if (busy) return // anti double soumission
    write.reset()
    if (action === 'SEND') write.mutate({ step: 'send', version: data.version })
    else if (action === 'ACCEPT' || action === 'REFUSE') setDeciding(action)
  }
  const confirm = (choice: Decision) => {
    if (busy) return // anti double soumission : double clic sur « Confirmer »
    write.mutate(
      { step: choice === 'ACCEPT' ? 'accept' : 'refuse', version: data.version },
      {
        onSuccess: () => { setDeciding(null) },
        // Refus de l'API (expiré, déjà décidé, déjà un devis accepté) : le devis est relu, le detail reste affiché.
        onError: (refusal) => { if (refusal instanceof ApiError && refusal.status === 409 && !isStaleVersion(refusal)) void reload() },
      },
    )
  }

  return (
    <Page>
      <title>{`${data.number} · PosePilot`}</title>
      <PageHeader title={data.number} beside={<QuoteStatusBadge status={data.status} />}>
        {actions.length > 0 && (
          <Stack direction="row" role="group" aria-label="Actions sur le devis" sx={{ flexWrap: 'wrap', gap: 1 }}>
            {actions.map((action, index) => (
              <Button
                key={action}
                variant={index === 0 && decision === null && !dirty ? 'contained' : 'outlined'}
                disabled={busy || (action === 'SEND' && dirty)}
                aria-describedby={action === 'SEND' && dirty ? 'quote-send-hint' : undefined}
                onClick={() => { run(action) }}
              >
                {action === 'SEND' && write.isPending && write.variables.step === 'send' ? 'Envoi…' : QUOTE_ACTION_LABELS[action]}
              </Button>
            ))}
          </Stack>
        )}
      </PageHeader>

      {editing && dirty && can('SEND') && (
        <Typography id="quote-send-hint" variant="body2" color="text.secondary" sx={{ mt: -1.5, mb: 2 }}>
          Enregistrez les modifications avant d’envoyer le devis.
        </Typography>
      )}
      {isStaleVersion(error) ? (
        <StaleVersionNotice onReload={() => { write.reset(); void reload() }}>{STALE_QUOTE}</StaleVersionNotice>
      ) : (
        write.isError && !fieldErrors && <ErrorMessage error={error} />
      )}
      {decision !== null && (
        <QuoteDecision
          decision={decision}
          number={data.number}
          totalInclTaxCents={data.totalInclTaxCents}
          pending={write.isPending}
          busy={busy}
          onConfirm={() => { confirm(decision) }}
          onCancel={() => { setDeciding(null) }}
        />
      )}

      <Box component="dl" sx={{ ...descriptionListSx, mb: 4 }}>
        <Item term="Intervention" num>
          <Link component={RouterLink} to={`/interventions/${String(data.interventionId)}`}>{data.interventionReference}</Link>
        </Item>
        <Item term="Client">{data.customerName}</Item>
        <Item term="Créé le" num>{formatDateTime(data.createdAt)}</Item>
        {data.sentAt && <Item term="Envoyé le" num>{formatDateTime(data.sentAt)}</Item>}
        {data.validUntil && <Item term="Valable jusqu’au" num>{formatDate(data.validUntil)}</Item>}
        {data.decidedAt && <Item term="Décidé le" num>{formatDateTime(data.decidedAt)}</Item>}
      </Box>

      <Box component="section" aria-labelledby="quote-lines-title">
        <Typography variant="h2" id="quote-lines-title">Lignes</Typography>
        {editing ? (
          <QuoteLinesEditor
            key={data.version}
            quote={data}
            submitLabel="Enregistrer le brouillon"
            pendingLabel="Enregistrement…"
            pending={write.isPending && write.variables.step === 'update'}
            busy={busy}
            serverError={write.variables?.step === 'update' ? error : null}
            onDirtyChange={setDirty}
            onSubmit={(lines) => {
              write.mutate({ step: 'update', lines, version: data.version }, { onSuccess: () => { setDirty(false) } })
            }}
          />
        ) : (
          <>
            <QuoteLinesTable lines={data.lines} />
            <QuoteTotals quote={data} />
          </>
        )}
      </Box>
    </Page>
  )
}

function Item({ term, num = false, children }: { term: string; num?: boolean; children: ReactNode }) {
  return (
    <div>
      <dt>{term}</dt>
      <dd className={num ? 'num' : undefined}>{children}</dd>
    </div>
  )
}

/** Retour vers la liste des devis de la navigation (« Devis » au magasin, « Mes devis » au client). */
function Page({ children }: { children: ReactNode }) {
  const back = useNavigation().find((item) => item.to.endsWith('/quotes'))
  return (
    <>
      {back && (
        <Link component={RouterLink} to={back.to} variant="body2" underline="hover" sx={{ display: 'inline-block', mb: 1.5 }}>
          ← {back.label}
        </Link>
      )}
      {children}
    </>
  )
}
