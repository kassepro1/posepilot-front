import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { login } from '../../../shared/auth/session'

/** Écran public : un bouton qui mène à la page de connexion de Keycloak (le mot de passe ne passe jamais ici). */
export function LoginPage() {
  const [search] = useSearchParams()
  const [redirecting, setRedirecting] = useState(false)
  const [failed, setFailed] = useState(false)
  const message = failed || search.has('error') ? 'La connexion a échoué.' : search.has('expired') ? 'Votre session a expiré. Reconnectez-vous.' : null

  return (
    <Box component="main" sx={{ maxWidth: 360, mx: 'auto', mt: { xs: 8, md: 16 }, px: 2, display: 'grid', gap: 3 }}>
      <title>Connexion · PosePilot</title>
      <Typography component="h1" sx={{ fontWeight: 600, fontSize: '1.5rem', letterSpacing: '-0.01em', color: 'primary.main' }}>
        PosePilot
      </Typography>
      {message && <Alert severity={failed || search.has('error') ? 'error' : 'info'}>{message}</Alert>}
      <Button
        variant="contained"
        disabled={redirecting}
        onClick={() => {
          setRedirecting(true)
          setFailed(false)
          // La page voulue (liste blanche dans session.ts) voyage dans l'état du flux OIDC.
          login(search.get('returnTo')).catch(() => { setRedirecting(false); setFailed(true) })
        }}
      >
        Se connecter
      </Button>
    </Box>
  )
}
