import { EmptyState } from '../../../shared/ui/EmptyState'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { Loading } from '../../../shared/ui/Loading'
import { useArtisans } from '../api'
import { ArtisanForm } from '../components/ArtisanForm'
import { ArtisanTable } from '../components/ArtisanTable'

export function ArtisansPage() {
  const artisans = useArtisans()
  return (
    <>
      <title>Artisans · PosePilot</title>
      <header className="page-header">
        <h1>Artisans</h1>
      </header>
      <div className="split">
        <section aria-label="Liste des artisans">
          {artisans.isPending ? (
            <Loading>Chargement des artisans…</Loading>
          ) : artisans.isError ? (
            <ErrorMessage error={artisans.error} />
          ) : artisans.data.length === 0 ? (
            <EmptyState>Aucun artisan enregistré. Ajoutez le premier avec le formulaire.</EmptyState>
          ) : (
            <ArtisanTable artisans={artisans.data} />
          )}
        </section>
        <ArtisanForm />
      </div>
    </>
  )
}
