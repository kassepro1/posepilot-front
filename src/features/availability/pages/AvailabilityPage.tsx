import { useParams } from 'react-router'
import { AvailabilityView } from '../components/AvailabilityView'

/** Disponibilités d'un artisan, ouvertes depuis sa fiche (côté magasin). L'API dit `404` hors périmètre. */
export function AvailabilityPage() {
  const { id = '' } = useParams()
  return <AvailabilityView key={id} id={id} />
}
