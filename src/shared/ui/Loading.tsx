import CircularProgress from '@mui/material/CircularProgress'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'

export function Loading({ children = 'Chargement…' }: { children?: string }) {
  return (
    <Stack role="status" direction="row" spacing={1.5} sx={{ alignItems: 'center', py: 2 }}>
      <CircularProgress size={18} aria-hidden />
      <Typography color="text.secondary">{children}</Typography>
    </Stack>
  )
}
