import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import { Link as RouterLink } from 'react-router'
import type { ApiError } from '../../../shared/api/ApiError'
import { formatSchedule } from '../../../shared/ui/format'

/**
 * `409 UNAVAILABILITY_CONFLICT` (contrat §4, §5.5) : le `detail`, les rendez-vous de `conflicts` en lien vers
 * leur intervention (l'API cloisonne à l'ouverture), et la seule issue : les déplanifier d'abord. Aucun
 * bouton pour passer outre : personne ne le peut (D21).
 */
export function ConflictNotice({ error }: { error: ApiError }) {
  return (
    <Alert severity="error" sx={{ mb: 3 }}>
      <Typography sx={{ fontWeight: 500 }}>{error.detail}</Typography>
      <Box component="ul" aria-label="Rendez-vous en conflit" sx={{ m: 0, my: 1, pl: 2.5 }}>
        {error.conflicts.map((conflict) => (
          <li key={conflict.interventionId}>
            <Link component={RouterLink} to={`/interventions/${String(conflict.interventionId)}`} color="inherit" underline="always" sx={{ fontWeight: 500 }}>
              {conflict.reference}
            </Link>
            <span className="num">{` · ${formatSchedule(conflict.scheduledDate, conflict.slot)}`}</span>
          </li>
        ))}
      </Box>
      <Typography variant="body2">Rien n’a été enregistré : déplanifiez ou replanifiez d’abord ces rendez-vous, puis recommencez.</Typography>
    </Alert>
  )
}
