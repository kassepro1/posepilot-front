import Box from '@mui/material/Box'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import { Link as RouterLink } from 'react-router'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { Loading } from '../../../shared/ui/Loading'
import { PageHeader } from '../../../shared/ui/PageHeader'
import { useArtisanName, useAvailability, useAvailabilityBusy } from '../api'
import { UnavailabilityForm } from './UnavailabilityForm'
import { UnavailabilityList } from './UnavailabilityList'
import { WeeklyGrid } from './WeeklyGrid'

interface Props {
  /** Identifiant de la fiche artisan (E32 à E35). */
  id: string
  /** Vue de l'intervenant sur ses propres disponibilités : formulation seulement, aucun droit. */
  own?: boolean
}

/**
 * Disponibilités d'un artisan, côté magasin et côté intervenant : la même vue. Tout ce qui s'affiche vient
 * de E32 ; le front ne calcule aucune disponibilité (AGENTS.md §4 sexies).
 */
export function AvailabilityView({ id, own = false }: Props) {
  const availability = useAvailability(id)
  const name = useArtisanName(id, !own)
  const busy = useAvailabilityBusy(id)
  const back = own ? null : (
    <Link component={RouterLink} to={`/artisans/${encodeURIComponent(id)}`} variant="body2" underline="hover" sx={{ display: 'inline-block', mb: 1.5 }}>
      {`← ${name.data ?? 'Fiche de l’artisan'}`}
    </Link>
  )

  if (availability.isPending) return <Page back={back}><Loading>Chargement des disponibilités…</Loading></Page>
  if (availability.isError) return <Page back={back}><ErrorMessage error={availability.error} /></Page>
  const { data } = availability
  const title = own ? 'Mes disponibilités' : 'Disponibilités'

  return (
    <Page back={back}>
      <title>{own || !name.data ? `${title} · PosePilot` : `${title} · ${name.data} · PosePilot`}</title>
      <PageHeader title={title} />
      <WeeklyGrid id={id} availability={data} busy={busy} />
      <Box component="section" aria-labelledby="absences-title">
        <Typography variant="h2" id="absences-title">Absences</Typography>
        <Typography sx={{ color: 'text.secondary', mb: 2 }}>
          Congés, formation, arrêt : aucun rendez-vous n’est proposé sur une absence.
        </Typography>
        <UnavailabilityList id={id} unavailabilities={data.unavailabilities} busy={busy} />
        <UnavailabilityForm id={id} busy={busy} />
      </Box>
    </Page>
  )
}

function Page({ back, children }: { back: ReactNode; children: ReactNode }) {
  return (
    <>
      {back}
      {children}
    </>
  )
}
