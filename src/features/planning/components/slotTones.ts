import type { SlotState } from '../../../shared/api/types'

/** Teinte de chaque état (couleurs du thème). Le libellé texte porte le sens ; la teinte ne fait que le doubler. */
export const SLOT_TONES = {
  FREE: { border: '1px solid', borderColor: 'divider', color: 'text.secondary' },
  HELD: { border: '1px dashed', borderColor: 'primary.main', color: 'primary.dark' },
  BUSY: { border: '1px solid', borderColor: 'primary.light', bgcolor: 'primary.light', color: 'primary.dark' },
  OFF: { border: '1px solid', borderColor: 'grey.100', bgcolor: 'grey.100', color: 'text.secondary' },
} as const satisfies Record<SlotState, object>
