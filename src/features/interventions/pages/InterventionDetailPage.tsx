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
import { InterventionQuote } from '../components/InterventionQuote'
import { ScheduleForm } from '../components/ScheduleForm'
import { StaleVersionNotice } from '../../../shared/ui/StaleVersionNotice'
import { StatusActions } from '../components/StatusActions'
import { TransitionConfirm } from '../components/TransitionConfirm'
import type { InterventionStatus } from '../../../shared/api/types'

/** Transitions qui défont un travail (déplanifier) ou ferment le dossier (annuler) : confirmées dans la page avant E3. */
const CONFIRMED_TRANSITIONS: readonly InterventionStatus[] = ['TO_SCHEDULE', 'CANCELLED']

export function InterventionDetailPage() {
  const { id = '' } = useParams()
  const intervention = useIntervention(id)
  const changeStatus = useChangeStatus(id)
  // Transition ou planification en cours : toutes les actions sont désactivées.
  const busy = useInterventionBusy(id)
  const reload = useReloadIntervention(id)
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [confirming, setConfirming] = useState<InterventionStatus | null>(null)
  // Affichage seulement (plan 005 §3) : même table que le menu, l'API décide des droits.
  const navigation = useNavigation()
  const customerLink = navigation.some((item) => item.to === '/customers')
  const quoteCreation = navigation.some((item) => item.to === '/quotes') // spec 007
  const quoteLink = navigation.some((item) => item.to.endsWith('/quotes'))

  if (intervention.isPending) return <Page><Loading>Chargement de l’intervention…</Loading></Page>
  if (intervention.isError) return <Page><ErrorMessage error={intervention.error} /></Page>

  const { data } = intervention
  // Spec 007 : planifier n'est proposé que si l'API le dit (`schedulable`) ; le formulaire disparaît
  // de lui-même après une planification réussie (ou toute autre transition).
  const transitions = data.allowedTransitions.filter((to) => to !== 'SCHEDULED' || data.schedulable)
  const scheduling = scheduleOpen && data.schedulable
  // Dérivé de la réponse (leçon L3) : une transition retirée par l'API ferme sa confirmation.
  const confirmation = confirming !== null && data.allowedTransitions.includes(confirming) ? confirming : null
  const transition = (to: InterventionStatus) => {
    if (busy) return // anti double soumission : Entrée ou double-clic avant le rendu
    setScheduleOpen(false)
    setConfirming(null)
    changeStatus.mutate({ to, version: data.version })
  }

  return (
    <Page>
      <title>{`${data.reference} · PosePilot`}</title>
      <PageHeader title={data.reference} beside={<StatusBadge status={data.status} />}>
        <StatusActions
          transitions={transitions}
          busy={busy}
          scheduleOpen={scheduling}
          onTransition={(to) => {
            if (busy) return
            if (CONFIRMED_TRANSITIONS.includes(to)) setConfirming(to)
            else transition(to)
          }}
          onOpenSchedule={() => { setScheduleOpen(true) }}
        />
      </PageHeader>
      {isStaleVersion(changeStatus.error) ? (
        <StaleVersionNotice onReload={() => { changeStatus.reset(); void reload() }}>L’intervention a été modifiée entre-temps.</StaleVersionNotice>
      ) : (
        changeStatus.isError && <ErrorMessage error={changeStatus.error} />
      )}
      {confirmation !== null && (
        <TransitionConfirm
          to={confirmation}
          reference={data.reference}
          busy={busy}
          onConfirm={() => { transition(confirmation) }}
          onCancel={() => { setConfirming(null) }}
        />
      )}
      {scheduling && <ScheduleForm interventionId={id} version={data.version} onClose={() => { setScheduleOpen(false) }} />}
      <InterventionInfo intervention={data} customerLink={customerLink} />
      <InterventionQuote intervention={data} canCreate={quoteCreation} quoteLink={quoteLink} />
      <InterventionHistory history={data.history} />
    </Page>
  )
}

/**
 * Retour vers la liste des interventions du menu (« Interventions » au magasin, « Mes interventions » au client),
 * sinon sa première entrée (« Mes rendez-vous » de l'intervenant). Spec 010 : l'accueil du magasin n'est plus la liste.
 */
function Page({ children }: { children: ReactNode }) {
  const navigation = useNavigation()
  const back = navigation.find((item) => item.to.endsWith('/interventions')) ?? navigation[0] ?? { to: '/interventions', label: 'Interventions' }
  return (
    <>
      <Link component={RouterLink} to={back.to} variant="body2" underline="hover" sx={{ display: 'inline-block', mb: 1.5 }}>
        ← {back.label}
      </Link>
      {children}
    </>
  )
}
