import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'

/**
 * Réponse `409 STALE_VERSION` : phrase fixe (le `detail` n'est pas contractuel), jamais de réessai seul.
 * Sert à l'intervention (002) et à la fiche artisan (006).
 */
export function StaleVersionNotice({ onReload, children }: { onReload: () => void; children: string }) {
  return (
    <Alert severity="error" sx={{ mb: 3 }} action={<Button color="inherit" variant="outlined" size="small" onClick={onReload}>Recharger</Button>}>
      {children}
    </Alert>
  )
}
