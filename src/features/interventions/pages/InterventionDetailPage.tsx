import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { Loading } from '../../../shared/ui/Loading'
import { StatusBadge } from '../../../shared/ui/StatusBadge'
import { isStaleVersion, useChangeStatus, useIntervention, useInterventionBusy, useReloadIntervention } from '../api'
import { InterventionHistory } from '../components/InterventionHistory'
import { InterventionInfo } from '../components/InterventionInfo'
import { ScheduleForm } from '../components/ScheduleForm'
import { StaleVersionNotice } from '../components/StaleVersionNotice'
import { StatusActions } from '../components/StatusActions'

export function InterventionDetailPage() {
  const { id = '' } = useParams()
  const intervention = useIntervention(id)
  const changeStatus = useChangeStatus(id)
  // Transition ou planification en cours : toutes les actions sont désactivées.
  const busy = useInterventionBusy(id)
  const reload = useReloadIntervention(id)
  const [scheduleOpen, setScheduleOpen] = useState(false)

  if (intervention.isPending) return <Page><Loading>Chargement de l’intervention…</Loading></Page>
  if (intervention.isError) return <Page><ErrorMessage error={intervention.error} /></Page>

  const { data } = intervention
  // Le formulaire n'existe que tant que l'API propose SCHEDULED : après une planification
  // réussie (ou toute autre transition), il disparaît de lui-même.
  const scheduling = scheduleOpen && data.allowedTransitions.includes('SCHEDULED')

  return (
    <Page>
      <title>{`${data.reference} · PosePilot`}</title>
      <header className="page-header">
        <div className="title-line">
          <h1 className="num">{data.reference}</h1>
          <StatusBadge status={data.status} />
        </div>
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
      </header>
      {isStaleVersion(changeStatus.error) ? (
        <StaleVersionNotice onReload={() => { changeStatus.reset(); void reload() }} />
      ) : (
        changeStatus.isError && <ErrorMessage error={changeStatus.error} />
      )}
      {scheduling && <ScheduleForm interventionId={id} version={data.version} onClose={() => { setScheduleOpen(false) }} />}
      <InterventionInfo intervention={data} />
      <InterventionHistory history={data.history} />
    </Page>
  )
}

function Page({ children }: { children: ReactNode }) {
  return (
    <>
      <Link to="/interventions" className="back-link">
        ← Interventions
      </Link>
      {children}
    </>
  )
}
