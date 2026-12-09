import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'
import { useState } from 'react'
import { ONBOARDING_STATUSES, type OnboardingStatus } from '../../../shared/api/types'
import { EmptyState } from '../../../shared/ui/EmptyState'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { ONBOARDING_STATUS_LABELS } from '../../../shared/ui/labels'
import { Loading } from '../../../shared/ui/Loading'
import { PageHeader } from '../../../shared/ui/PageHeader'
import { useArtisans } from '../api'
import { ArtisanForm } from '../components/ArtisanForm'
import { ArtisanTable } from '../components/ArtisanTable'

export function ArtisansPage() {
  // Filtre d'écran (pas dans l'URL) : une valeur de l'enum ou rien, choisie dans la liste.
  const [status, setStatus] = useState<OnboardingStatus | undefined>()
  const artisans = useArtisans(true, status)
  return (
    <>
      <title>Artisans · PosePilot</title>
      <PageHeader title="Artisans" />
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) 300px' }, gap: { xs: 4, md: 6 }, alignItems: 'start' }}>
        <section aria-label="Liste des artisans">
          <Box role="search" aria-label="Filtrer les artisans" sx={{ maxWidth: 240, mb: 2.5 }}>
            <TextField
              id="filter-onboarding"
              select
              label="Statut"
              value={status ?? ''}
              onChange={(event) => { setStatus((event.target.value || undefined) as OnboardingStatus | undefined) }}
            >
              <option value="">Tous les statuts</option>
              {ONBOARDING_STATUSES.map((value) => (
                <option key={value} value={value}>{ONBOARDING_STATUS_LABELS[value]}</option>
              ))}
            </TextField>
          </Box>
          {artisans.isPending ? (
            <Loading>Chargement des artisans…</Loading>
          ) : artisans.isError ? (
            <ErrorMessage error={artisans.error} />
          ) : artisans.data.length === 0 ? (
            <EmptyState>{status ? 'Aucun artisan à ce statut.' : 'Aucun artisan enregistré. Ajoutez le premier avec le formulaire.'}</EmptyState>
          ) : (
            <ArtisanTable artisans={artisans.data} />
          )}
        </section>
        <ArtisanForm title="Nouvel artisan" />
      </Box>
    </>
  )
}
