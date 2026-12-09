import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import { Link as RouterLink } from 'react-router'
import { PageHeader } from '../shared/ui/PageHeader'

export function NotFoundPage() {
  return (
    <>
      <title>Page introuvable · PosePilot</title>
      <PageHeader title="Page introuvable" />
      <Typography>
        Cette adresse ne correspond à aucun écran. <Link component={RouterLink} to="/interventions">Revenir aux interventions</Link>
      </Typography>
    </>
  )
}
