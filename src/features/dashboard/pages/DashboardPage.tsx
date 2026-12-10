import Box from '@mui/material/Box'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import { Link as RouterLink } from 'react-router'
import { INTERVENTION_STATUSES } from '../../../shared/api/types'
import { EmptyState } from '../../../shared/ui/EmptyState'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { formatPercent, formatWeek } from '../../../shared/ui/format'
import { ACCEPTANCE_RATE_LABEL, QUOTE_COUNT_LABELS, READY_TO_SCHEDULE_LABEL, SCHEDULED_THIS_WEEK_LABEL } from '../../../shared/ui/labels'
import { Loading } from '../../../shared/ui/Loading'
import { PageHeader } from '../../../shared/ui/PageHeader'
import { StatusBadge } from '../../../shared/ui/StatusBadge'
import { useDashboard } from '../api'
import { Figures } from '../components/Figures'
import { WorkloadTable } from '../components/WorkloadTable'

const TITLE = 'Tableau de bord'

/** Section titrée (région nommée par son `h2`), séparée par un filet : pas de carte. La première suit déjà le filet de l'en-tête. */
function Section({ id, title, aside, first = false, children }: { id: string; title: string; aside?: ReactNode; first?: boolean; children: ReactNode }) {
  return (
    <Box component="section" aria-labelledby={id} sx={{ pt: first ? 0 : 2.5, pb: 3.5, borderTop: first ? 0 : 1, borderColor: 'divider' }}>
      <Stack direction="row" sx={{ alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', columnGap: 2, mb: 2 }}>
        <Typography variant="h2" id={id} sx={{ mb: 0 }}>{title}</Typography>
        {aside}
      </Stack>
      {children}
    </Box>
  )
}

const caption = (text: string) => <Typography variant="body2" color="text.secondary">{text}</Typography>

/**
 * Tableau de bord du magasin (E39). Chaque nombre est celui de la réponse, affiché tel quel : aucun total,
 * aucun taux n'est calculé ici (AGENTS.md §4 sexies, test de source AC-75).
 */
export function DashboardPage() {
  const dashboard = useDashboard()
  return (
    <>
      <title>{`${TITLE} · PosePilot`}</title>
      <PageHeader title={TITLE} />
      {dashboard.isPending ? (
        <Loading>Chargement du tableau de bord…</Loading>
      ) : dashboard.isError ? (
        <ErrorMessage error={dashboard.error} />
      ) : (
        <>
          <Section id="dashboard-interventions" title="Interventions" first>
            <Figures
              figures={INTERVENTION_STATUSES.map((status) => ({ key: status, label: <StatusBadge status={status} />, value: dashboard.data.interventionsByStatus[status] }))}
            />
          </Section>
          <Box sx={{ display: 'grid', gridTemplateColumns: { md: '1fr 1fr' }, columnGap: 6 }}>
            <Section id="dashboard-to-schedule" title="À planifier" aside={caption(`Semaine ${formatWeek(dashboard.data.weekStart, dashboard.data.weekEnd)}`)}>
              <Figures
                figures={[
                  { key: 'ready', label: READY_TO_SCHEDULE_LABEL, value: dashboard.data.readyToSchedule },
                  { key: 'week', label: SCHEDULED_THIS_WEEK_LABEL, value: dashboard.data.scheduledThisWeek },
                ]}
              />
            </Section>
            <Section id="dashboard-quotes" title="Devis">
              <Figures
                figures={[
                  ...(['sent', 'accepted', 'refused', 'expired'] as const).map((key) => ({ key, label: QUOTE_COUNT_LABELS[key], value: dashboard.data.quotes[key] })),
                  { key: 'rate', label: ACCEPTANCE_RATE_LABEL, value: formatPercent(dashboard.data.quotes.acceptanceRate) },
                ]}
              />
            </Section>
          </Box>
          <Section
            id="dashboard-workload"
            title="Charge des intervenants"
            aside={<Link component={RouterLink} to="/planning" variant="body2" underline="hover">Voir le planning</Link>}
          >
            {dashboard.data.artisanWorkload.length === 0
              ? <EmptyState>Aucun intervenant.</EmptyState>
              : <WorkloadTable workloads={dashboard.data.artisanWorkload} labelledBy="dashboard-workload" />}
          </Section>
        </>
      )}
    </>
  )
}
