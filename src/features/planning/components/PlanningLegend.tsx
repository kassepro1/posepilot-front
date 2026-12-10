import Box from '@mui/material/Box'
import { SLOT_STATES } from '../../../shared/api/types'
import { SLOT_STATE_DESCRIPTIONS, SLOT_STATE_LABELS } from '../../../shared/ui/labels'
import { SLOT_TONES } from './slotTones'

/** Légende : chaque état en texte, avec la pastille de sa teinte (décorative). */
export function PlanningLegend() {
  return (
    <Box component="ul" aria-label="Légende" sx={{ display: 'flex', flexWrap: 'wrap', gap: { xs: 1, sm: 3 }, listStyle: 'none', p: 0, m: 0, mt: 2, color: 'text.secondary', fontSize: '0.8125rem' }}>
      {SLOT_STATES.map((state) => (
        <Box component="li" key={state} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Box aria-hidden sx={{ ...SLOT_TONES[state], width: 14, height: 14, borderRadius: 0.5, flexShrink: 0 }} />
          <span><Box component="strong" sx={{ fontWeight: 500, color: 'text.primary' }}>{SLOT_STATE_LABELS[state]}</Box> : {SLOT_STATE_DESCRIPTIONS[state]}</span>
        </Box>
      ))}
    </Box>
  )
}
