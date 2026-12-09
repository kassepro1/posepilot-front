import Chip from '@mui/material/Chip'
import type { OnboardingStatus } from '../../../shared/api/types'
import { BADGE_TONES } from '../../../shared/ui/badgeTones'
import { ONBOARDING_STATUS_LABELS } from '../../../shared/ui/labels'

const TONE: Record<OnboardingStatus, keyof typeof BADGE_TONES> = {
  INVITED: 'off',
  DOCUMENTS_PENDING: 'done',
  UNDER_REVIEW: 'ongoing',
  ACTIVE: 'planned',
  REJECTED: 'rejected',
}

/** Statut d'onboarding : libellé texte, la couleur ne fait que le doubler. */
export function OnboardingBadge({ status }: { status: OnboardingStatus }) {
  return <Chip label={ONBOARDING_STATUS_LABELS[status]} {...BADGE_TONES[TONE[status]]} />
}
