import Link from '@mui/material/Link'
import { useState, type ReactNode } from 'react'
import { Link as RouterLink, useParams } from 'react-router'
import { useNavigation } from '../../../shared/auth/me'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { Loading } from '../../../shared/ui/Loading'
import { PageHeader } from '../../../shared/ui/PageHeader'
import { StatusBadge } from '../../../shared/ui/StatusBadge'
import { isStaleVersion, useChangeStatus, useIntervention, useInterventionBusy, useReloadIntervention } from '../api'
import { InterventionHistory } from '../components/InterventionHistory'
import { InterventionInfo } from '../components/InterventionInfo'
import { ScheduleForm } from '../components/ScheduleForm'
import { StaleVersionNotice } from '../../../shared/ui/StaleVersionNotice'
import { StatusActions } from '../components/StatusActions'

export function InterventionDetailPage() {
  const { id = '' } = useParams()
  const intervention = useIntervention(id)
  const changeStatus = useChangeStatus(id)
  // Transition ou planification en cours : toutes les actions sont désactivées.
  const busy = useInterventionBusy(id)
  const reload = useReloadIntervention(id)
  const [scheduleOpen, setScheduleOpen] = useState(false)
  // Affichage seulement (plan 005 §3) : même table que le menu, l'API décide des droits.
  const customerLink = useNavigation().some((item) => item.to === '/customers')

  if (intervention.isPending) return <Page><Loading>Chargement de l’intervention…</Loading></Page>
  if (intervention.isError) return <Page><ErrorMessage error={intervention.error} /></Page>

  const { data } = intervention
  // Le formulaire n'existe que tant que l'API propose SCHEDULED : après une planification
  // réussie (ou toute autre transition), il disparaît de lui-même.
  const scheduling = scheduleOpen && data.allowedTransitions.includes('SCHEDULED')

  return (
    <Page>
      <title>{`${data.reference} · PosePilot`}</title>
      <PageHeader title={data.reference} beside={<StatusBadge status={data.status} />}>
        <StatusActions
          transitions={data.allowedTransitions}
          busy={busy}
          scheduleOpen={scheduling}
          onTransition={(to) => {
            if (busy) return // anti double soumission : Entrée ou double-clic avant le rendu
            setScheduleOpen(false)
            changeStatus.mutate({ to, version: data.version })
          }}
          onOpenSchedule={() => { setScheduleOpen(true) }}
        />
      </PageHeader>
      {isStaleVersion(changeStatus.error) ? (
        <StaleVersionNotice onReload={() => { changeStatus.reset(); void reload() }}>L’intervention a été modifiée entre-temps.</StaleVersionNotice>
      ) : (
        changeStatus.isError && <ErrorMessage error={changeStatus.error} />
      )}
      {scheduling && <ScheduleForm interventionId={id} version={data.version} onClose={() => { setScheduleOpen(false) }} />}
      <InterventionInfo intervention={data} customerLink={customerLink} />
      <InterventionHistory history={data.history} />
    </Page>
  )
}

/** Retour vers la première entrée du menu (« Interventions » au magasin, « Mes interventions » ailleurs). */
function Page({ children }: { children: ReactNode }) {
  const back = useNavigation()[0] ?? { to: '/interventions', label: 'Interventions' }
  return (
    <>
      <Link component={RouterLink} to={back.to} variant="body2" underline="hover" sx={{ display: 'inline-block', mb: 1.5 }}>
        ← {back.label}
      </Link>
      {children}
    </>
  )
}
