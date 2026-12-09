import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'

/** Réponse `409 STALE_VERSION` : phrase fixe (le `detail` n'est pas contractuel), jamais de réessai seul. */
export function StaleVersionNotice({ onReload }: { onReload: () => void }) {
  return (
    <Alert severity="error" sx={{ mb: 3 }} action={<Button color="inherit" variant="outlined" size="small" onClick={onReload}>Recharger</Button>}>
      L’intervention a été modifiée entre-temps.
    </Alert>
  )
}
