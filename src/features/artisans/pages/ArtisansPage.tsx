import Box from '@mui/material/Box'
import { EmptyState } from '../../../shared/ui/EmptyState'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { Loading } from '../../../shared/ui/Loading'
import { PageHeader } from '../../../shared/ui/PageHeader'
import { useArtisans } from '../api'
import { ArtisanForm } from '../components/ArtisanForm'
import { ArtisanTable } from '../components/ArtisanTable'

export function ArtisansPage() {
  const artisans = useArtisans()
  return (
    <>
      <title>Artisans · PosePilot</title>
      <PageHeader title="Artisans" />
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) 300px' }, gap: { xs: 4, md: 6 }, alignItems: 'start' }}>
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
      </Box>
    </>
  )
}
