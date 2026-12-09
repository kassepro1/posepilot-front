import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'

/** Titre de page (h1), éléments à côté du titre, action(s) à droite ; filet dessous. */
export function PageHeader({ title, beside, children }: { title: string; beside?: ReactNode; children?: ReactNode }) {
  return (
    <Stack
      component="header"
      direction="row"
      sx={{ flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 2, pb: 2.5, mb: 3, borderBottom: 1, borderColor: 'divider' }}
    >
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
        <Typography variant="h1">{title}</Typography>
        {beside}
      </Stack>
      {children}
    </Stack>
  )
}
