import { useLinkedArtisan } from '../../../shared/auth/me'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { Loading } from '../../../shared/ui/Loading'
import { PageHeader } from '../../../shared/ui/PageHeader'
import { ArtisanProfileView } from '../components/ArtisanProfileView'
import { ClaimInvitationForm } from '../components/ClaimInvitationForm'

/**
 * « Mon profil » de l'intervenant : sans fiche liée (`Me.artisanId` à `null`), le seul formulaire du code
 * d'invitation (E24) ; ensuite sa fiche (E16), la même vue que celle du magasin.
 */
export function MyProfilePage() {
  const linked = useLinkedArtisan()
  if (linked.isPending) return <Loading>Chargement…</Loading>
  if (linked.error) return <ErrorMessage error={linked.error} />
  if (linked.artisanId === null) {
    return (
      <>
        <title>Mon profil · PosePilot</title>
        <PageHeader title="Mon profil" />
        <ClaimInvitationForm />
      </>
    )
  }
  return <ArtisanProfileView id={String(linked.artisanId)} own />
}
