import Box from '@mui/material/Box'
import Link from '@mui/material/Link'
import TableCell from '@mui/material/TableCell'
import { Link as RouterLink } from 'react-router'
import { formatDay } from '../../../shared/ui/format'
import { SLOT_LABELS, SLOT_STATE_LABELS } from '../../../shared/ui/labels'
import type { PlanningSlot } from '../types'
import { SLOT_TONES } from './slotTones'

/** Ce que dit la cellule après son état : la référence (BUSY), le détenteur (HELD). Selon `state` seul. */
function detail(slot: PlanningSlot) {
  if (slot.state === 'BUSY' && slot.intervention) return { spoken: `, ${slot.intervention.reference}`, shown: <Link component={RouterLink} to={`/interventions/${String(slot.intervention.id)}`} sx={{ color: 'inherit' }}>{slot.intervention.reference}</Link> }
  if (slot.state === 'HELD' && slot.heldBy !== null) return { spoken: ` par ${slot.heldBy}`, shown: `par ${slot.heldBy}` }
  return null
}

/**
 * Une demi-journée. Son nom accessible est complet (« Atelier Martin, lundi 7 décembre, matin : occupé,
 * INT-2026-0005 ») ; le texte visible porte l'état, la teinte ne fait que le doubler.
 */
export function PlanningCell({ artisanName, slot }: { artisanName: string; slot: PlanningSlot }) {
  const label = SLOT_STATE_LABELS[slot.state]
  const more = detail(slot)
  return (
    <TableCell aria-label={`${artisanName}, ${formatDay(slot.date)}, ${SLOT_LABELS[slot.slot]} : ${label.toLowerCase()}${more?.spoken ?? ''}`} sx={{ p: 0.5, verticalAlign: 'top' }}>
      <Box sx={{ ...SLOT_TONES[slot.state], borderRadius: 1, px: 0.75, py: 0.5, minHeight: 44, fontSize: '0.75rem', lineHeight: 1.35, fontWeight: slot.state === 'BUSY' ? 500 : 400 }}>
        {label}
        {more && <>{' '}<Box component="span" sx={{ display: 'block', overflowWrap: 'anywhere' }}>{more.shown}</Box></>}
      </Box>
    </TableCell>
  )
}
