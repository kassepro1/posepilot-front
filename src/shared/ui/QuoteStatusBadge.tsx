import Chip from '@mui/material/Chip'
import type { QuoteStatus } from '../api/types'
import { BADGE_TONES } from './badgeTones'
import { QUOTE_STATUS_LABELS } from './labels'

const TONE: Record<QuoteStatus, keyof typeof BADGE_TONES> = {
  DRAFT: 'done',
  SENT: 'ongoing',
  ACCEPTED: 'planned',
  REFUSED: 'rejected',
  EXPIRED: 'off',
}

/** Statut d'un devis (liste, détail, bloc « Devis » d'une intervention) : libellé texte, la couleur le double. */
export function QuoteStatusBadge({ status }: { status: QuoteStatus }) {
  return <Chip label={QUOTE_STATUS_LABELS[status]} {...BADGE_TONES[TONE[status]]} />
}
