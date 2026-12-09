import type { InterventionStatus } from '../../../shared/api/types'
import { ACTION_LABELS } from '../../../shared/ui/labels'

interface Props {
  /** `allowedTransitions` tel que renvoyé par l'API, dans son ordre. */
  transitions: InterventionStatus[]
  busy: boolean
  scheduleOpen: boolean
  onTransition: (to: InterventionStatus) => void
  onOpenSchedule: () => void
}

/**
 * Une action par transition autorisée. La première est l'action dominante.
 * `SCHEDULED` ouvre le formulaire de planification au lieu d'appeler E3 ;
 * une fois le formulaire ouvert, c'est lui qui porte l'action dominante.
 */
export function StatusActions({ transitions, busy, scheduleOpen, onTransition, onOpenSchedule }: Props) {
  const visible = scheduleOpen ? transitions.filter((t) => t !== 'SCHEDULED') : transitions
  if (visible.length === 0) return null
  return (
    <div className="actions" role="group" aria-label="Actions sur l’intervention">
      {visible.map((to, index) => (
        <button
          key={to}
          type="button"
          className={index === 0 && !scheduleOpen ? 'btn btn-primary' : 'btn'}
          disabled={busy}
          aria-controls={to === 'SCHEDULED' ? 'schedule-form' : undefined}
          aria-expanded={to === 'SCHEDULED' ? false : undefined}
          onClick={() => { if (to === 'SCHEDULED') onOpenSchedule(); else onTransition(to) }}
        >
          {ACTION_LABELS[to]}
        </button>
      ))}
    </div>
  )
}
