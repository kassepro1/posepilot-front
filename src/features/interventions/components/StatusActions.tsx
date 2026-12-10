import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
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
 * Une action par transition autorisée. La première est l'action dominante (`contained`), sauf l'annulation,
 * qui ne l'est jamais (spec 007 : quand la planification n'est pas proposée, il ne reste qu'elle ; « Créer un devis » domine alors).
 * `SCHEDULED` ouvre le formulaire de planification au lieu d'appeler E3 ;
 * une fois le formulaire ouvert, c'est lui qui porte l'action dominante.
 */
export function StatusActions({ transitions, busy, scheduleOpen, onTransition, onOpenSchedule }: Props) {
  const visible = scheduleOpen ? transitions.filter((t) => t !== 'SCHEDULED') : transitions
  if (visible.length === 0) return null
  return (
    <Stack direction="row" role="group" aria-label="Actions sur l’intervention" sx={{ flexWrap: 'wrap', gap: 1 }}>
      {visible.map((to, index) => (
        <Button
          key={to}
          variant={index === 0 && !scheduleOpen && to !== 'CANCELLED' ? 'contained' : 'outlined'}
          disabled={busy}
          aria-controls={to === 'SCHEDULED' ? 'schedule-form' : undefined}
          aria-expanded={to === 'SCHEDULED' ? false : undefined}
          onClick={() => { if (to === 'SCHEDULED') onOpenSchedule(); else onTransition(to) }}
        >
          {ACTION_LABELS[to]}
        </Button>
      ))}
    </Stack>
  )
}
