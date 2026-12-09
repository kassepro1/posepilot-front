import { useParams } from 'react-router'
import { ArtisanProfileView } from '../components/ArtisanProfileView'

/** Fiche d'un artisan côté magasin (E16) : dossier, contrôle, code d'invitation selon `allowedActions`. */
export function ArtisanDetailPage() {
  const { id = '' } = useParams()
  return <ArtisanProfileView key={id} id={id} />
}
