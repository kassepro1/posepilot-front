import Box from '@mui/material/Box'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import { Link as RouterLink, useRouteError } from 'react-router'
import { ErrorMessage } from '../shared/ui/ErrorMessage'

/**
 * `errorElement` de la route racine : remplace l'écran par défaut du routeur, qui affiche le message et la pile.
 * Rend le `detail` d'une `ApiError`, sinon le message générique (jamais une trace).
 */
export function RootErrorPage() {
  const error = useRouteError()
  return (
    <Box component="main" sx={{ maxWidth: 720, mx: 'auto', p: 3 }}>
      <title>Erreur · PosePilot</title>
      <Typography sx={{ fontWeight: 700, mb: 2 }}>PosePilot</Typography>
      <ErrorMessage error={error} />
      <Link component={RouterLink} to="/">Revenir à l’accueil</Link>
    </Box>
  )
}
