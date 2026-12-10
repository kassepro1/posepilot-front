import Box from '@mui/material/Box'
import type { ReactNode } from 'react'

export interface Figure {
  key: string
  label: ReactNode
  /** Déjà formaté : un nombre reçu de l'API, ou son pourcentage. */
  value: string | number
}

/** Indicateurs en liste de définitions (`dt` libellé, `dd` nombre) : du texte, pas de carte ni de graphique. */
export function Figures({ figures }: { figures: Figure[] }) {
  return (
    <Box component="dl" sx={{ display: 'flex', flexWrap: 'wrap', gap: { xs: 3, sm: 5 }, m: 0 }}>
      {figures.map((figure) => (
        <Box key={figure.key} sx={{ minWidth: 96 }}>
          <Box component="dt" sx={{ fontSize: '0.8125rem', color: 'text.secondary', mb: 0.75 }}>{figure.label}</Box>
          <Box component="dd" className="num" sx={{ m: 0, fontSize: '1.75rem', fontWeight: 600, lineHeight: 1.1, color: 'text.primary' }}>{figure.value}</Box>
        </Box>
      ))}
    </Box>
  )
}
