import Chip from '@mui/material/Chip'
import type { InterventionStatus } from '../api/types'
import { BADGE_TONES } from './badgeTones'
import { STATUS_LABELS } from './labels'

const TONE: Record<InterventionStatus, keyof typeof BADGE_TONES> = {
  TO_SCHEDULE: 'todo',
  SCHEDULED: 'planned',
  IN_PROGRESS: 'ongoing',
  DONE: 'done',
  CANCELLED: 'off',
}

export function StatusBadge({ status }: { status: InterventionStatus }) {
  return <Chip label={STATUS_LABELS[status]} {...BADGE_TONES[TONE[status]]} />
}
