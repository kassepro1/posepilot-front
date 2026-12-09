import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'

export function EmptyState({ children }: { children: ReactNode }) {
  return <Typography color="text.secondary">{children}</Typography>
}
