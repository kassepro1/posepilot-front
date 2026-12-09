import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { Loading } from '../../../shared/ui/Loading'
import { StatusBadge } from '../../../shared/ui/StatusBadge'
import { useChangeStatus, useIntervention } from '../api'
import { InterventionHistory } from '../components/InterventionHistory'
import { InterventionInfo } from '../components/InterventionInfo'
import { ScheduleForm } from '../components/ScheduleForm'
import { StatusActions } from '../components/StatusActions'

export function InterventionDetailPage() {
  const { id = '' } = useParams()
  const intervention = useIntervention(id)
  const changeStatus = useChangeStatus(id)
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
          busy={changeStatus.isPending}
          scheduleOpen={scheduling}
          onTransition={(to) => {
            setScheduleOpen(false)
            changeStatus.mutate({ to })
          }}
          onOpenSchedule={() => { setScheduleOpen(true) }}
        />
      </header>
      {changeStatus.isError && <ErrorMessage error={changeStatus.error} />}
      {scheduling && <ScheduleForm interventionId={id} onClose={() => { setScheduleOpen(false) }} />}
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
