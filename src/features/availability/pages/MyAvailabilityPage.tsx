import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import { Link as RouterLink } from 'react-router'
import { useLinkedArtisan } from '../../../shared/auth/me'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { Loading } from '../../../shared/ui/Loading'
import { PageHeader } from '../../../shared/ui/PageHeader'
import { AvailabilityView } from '../components/AvailabilityView'

/**
 * « Mes disponibilités » de l'intervenant : celles de sa fiche (`Me.artisanId`) ; sans fiche liée, l'invitation
 * à saisir son code dans « Mon profil ». Aucun identifiant n'est choisi ici : il vient de E10.
 */
export function MyAvailabilityPage() {
  const linked = useLinkedArtisan()
  if (linked.isPending) return <Loading>Chargement…</Loading>
  if (linked.error) return <ErrorMessage error={linked.error} />
  if (linked.artisanId === null) {
    return (
      <>
        <title>Mes disponibilités · PosePilot</title>
        <PageHeader title="Mes disponibilités" />
        <Typography sx={{ maxWidth: 560 }}>
          Votre compte n’est pas encore lié à une fiche d’intervenant. Saisissez le code d’invitation remis par le magasin
          dans <Link component={RouterLink} to="/my/profile">Mon profil</Link>, puis revenez ici.
        </Typography>
      </>
    )
  }
  return <AvailabilityView id={String(linked.artisanId)} own />
}
