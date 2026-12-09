import type { ChipProps } from '@mui/material/Chip'

/** Tons de badge (couleurs du thème). Le libellé porte toujours le sens ; la couleur ne fait que le doubler. */
export const BADGE_TONES = {
  todo: { variant: 'outlined', sx: { borderColor: 'warning.main' } },
  planned: { sx: { bgcolor: 'primary.light', color: 'primary.dark' } },
  ongoing: { color: 'primary' },
  done: {},
  off: { variant: 'outlined', sx: { borderStyle: 'dashed', color: 'text.secondary' } },
  rejected: { variant: 'outlined', color: 'error' },
} satisfies Record<string, ChipProps>
