import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useState, type ReactNode } from 'react'
import { Link as RouterLink } from 'react-router'
import type { ArtisanAction } from '../../../shared/api/types'
import { Absent } from '../../../shared/ui/Absent'
import { descriptionListSx } from '../../../shared/ui/descriptionList'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { formatPhone, formatSiret } from '../../../shared/ui/format'
import { ARTISAN_ACTION_LABELS, ENGAGEMENT_TYPE_LABELS, SUBMIT_OWN_LABEL, TRADE_LABELS } from '../../../shared/ui/labels'
import { Loading } from '../../../shared/ui/Loading'
import { PageHeader } from '../../../shared/ui/PageHeader'
import { StaleVersionNotice } from '../../../shared/ui/StaleVersionNotice'
import { isStaleVersion, STALE_PROFILE, useArtisanProfile, useInvitation, useOnboarding, useProfileBusy, useReloadArtisanProfile } from '../api'
import { ArtisanForm } from './ArtisanForm'
import { DocumentsSection } from './DocumentsSection'
import { InvitationPanel } from './InvitationPanel'
import { OnboardingBadge } from './OnboardingBadge'
import { RejectForm } from './RejectForm'
import type { Invitation } from '../types'

const PENDING_LABELS: Partial<Record<ArtisanAction, string>> = { SUBMIT: 'Envoi…', APPROVE: 'Validation…', INVITE: 'Génération…' }

interface Props {
  /** Identifiant de la fiche (E16). */
  id: string
  /** Vue de l'intervenant sur sa propre fiche (« Mon profil ») : formulation seulement, aucun droit. */
  own?: boolean
}

/**
 * Fiche d'un artisan, côté magasin et côté intervenant : la même vue. Ce qui diffère vient de
 * `allowedActions` (E16), jamais d'un rôle : une action absente de la liste n'a pas de bouton.
 */
export function ArtisanProfileView({ id, own = false }: Props) {
  const profile = useArtisanProfile(id)
  const busy = useProfileBusy(id)
  const reload = useReloadArtisanProfile(id)
  const submit = useOnboarding(id, 'submit')
  const approve = useOnboarding(id, 'approve')
  // Code d'invitation : état local de l'écran seulement (AC-51), perdu en quittant la page.
  const [invitation, setInvitation] = useState<Invitation | null>(null)
  const invite = useInvitation(id, setInvitation)
  const [editing, setEditing] = useState(false)
  const [rejecting, setRejecting] = useState(false)

  if (profile.isPending) return <Page own={own}><Loading>Chargement de la fiche…</Loading></Page>
  if (profile.isError) return <Page own={own}><ErrorMessage error={profile.error} /></Page>
  const { data } = profile
  const can = (action: ArtisanAction) => data.allowedActions.includes(action)
  // États d'écran dérivés de la réponse de l'API (leçon L3) : une action retirée ferme son formulaire.
  const rejectOpen = rejecting && can('REJECT')
  const editOpen = editing && can('EDIT')
  const actions = data.allowedActions.filter((action) => action !== 'EDIT' && !(action === 'REJECT' && rejectOpen))
  const stepError = [submit, approve, invite].find((mutation) => mutation.isError)?.error

  const resetErrors = () => { submit.reset(); approve.reset(); invite.reset() }
  const run = (action: ArtisanAction) => {
    if (busy) return // anti double soumission : double-clic avant le rendu
    resetErrors()
    if (action === 'REJECT') setRejecting(true)
    else if (action === 'INVITE') invite.mutate()
    else if (action === 'SUBMIT') submit.mutate({ version: data.version })
    else approve.mutate({ version: data.version })
  }
  const pending = (action: ArtisanAction) =>
    (action === 'SUBMIT' && submit.isPending) || (action === 'APPROVE' && approve.isPending) || (action === 'INVITE' && invite.isPending)
  const label = (action: ArtisanAction) =>
    pending(action) ? PENDING_LABELS[action] : action === 'SUBMIT' && own ? SUBMIT_OWN_LABEL : ARTISAN_ACTION_LABELS[action]

  return (
    <Page own={own}>
      <title>{`${own ? 'Mon profil' : data.name} · PosePilot`}</title>
      <PageHeader title={own ? 'Mon profil' : data.name} beside={<OnboardingBadge status={data.onboardingStatus} />}>
        {actions.length > 0 && (
          <Stack direction="row" role="group" aria-label="Actions sur le dossier" sx={{ flexWrap: 'wrap', gap: 1 }}>
            {actions.map((action, index) => (
              <Button
                key={action}
                variant={index === 0 && !rejectOpen ? 'contained' : 'outlined'}
                disabled={busy}
                onClick={() => { run(action) }}
              >
                {label(action)}
              </Button>
            ))}
          </Stack>
        )}
      </PageHeader>

      {data.rejectionReason !== null && (
        <Alert severity="error" variant="outlined" sx={{ mb: 3 }}>{`Dossier refusé : ${data.rejectionReason}`}</Alert>
      )}
      {isStaleVersion(stepError) ? (
        <StaleVersionNotice onReload={() => { resetErrors(); void reload() }}>{STALE_PROFILE}</StaleVersionNotice>
      ) : (
        stepError !== undefined && <ErrorMessage error={stepError} />
      )}
      {invitation && <InvitationPanel invitation={invitation} />}
      {rejectOpen && <RejectForm id={id} version={data.version} onClose={() => { setRejecting(false) }} />}

      <Box component="section" aria-labelledby="profile-title" sx={{ mb: 5 }}>
        <Stack direction="row" sx={{ alignItems: 'baseline', justifyContent: 'space-between' }}>
          <Typography variant="h2" id="profile-title">Profil</Typography>
          <Stack direction="row" spacing={2} sx={{ alignItems: 'baseline' }}>
            {/* Spec 008 : l'intervenant a « Mes disponibilités » dans son menu ; le magasin passe par la fiche. */}
            {!own && <Link component={RouterLink} to={`/artisans/${encodeURIComponent(id)}/availability`} variant="body2">Disponibilités</Link>}
            {can('EDIT') && !editOpen && (
              <Button size="small" variant="outlined" disabled={busy} onClick={() => { setEditing(true) }}>{ARTISAN_ACTION_LABELS.EDIT}</Button>
            )}
          </Stack>
        </Stack>
        {editOpen ? (
          <Box sx={{ maxWidth: 420 }}>
            <ArtisanForm title="Modifier le profil" artisan={data} onSaved={() => { setEditing(false) }} onCancel={() => { setEditing(false) }} />
          </Box>
        ) : (
          <Box component="dl" sx={descriptionListSx}>
            {own && <Item term="Nom">{data.name}</Item>}
            <Item term="Type d’engagement">{ENGAGEMENT_TYPE_LABELS[data.engagementType]}</Item>
            <Item term="SIRET" num>{data.siret ? formatSiret(data.siret) : <Absent />}</Item>
            <Item term="Métiers">{data.trades.length > 0 ? data.trades.map((trade) => TRADE_LABELS[trade]).join(', ') : <Absent />}</Item>
            <Item term="Téléphone" num>{formatPhone(data.phone)}</Item>
            <Item term="Compte intervenant">{data.linked ? 'Lié' : 'Non lié'}</Item>
          </Box>
        )}
      </Box>

      <DocumentsSection id={id} profile={data} busy={busy} />
    </Page>
  )
}

function Item({ term, num = false, children }: { term: string; num?: boolean; children: ReactNode }) {
  return (
    <div>
      <dt>{term}</dt>
      <dd className={num ? 'num' : undefined}>{children}</dd>
    </div>
  )
}

/** Côté magasin, un retour vers la liste ; l'espace intervenant n'en a pas (« Mon profil » est dans le menu). */
function Page({ own, children }: { own: boolean; children: ReactNode }) {
  return (
    <>
      {!own && (
        <Link component={RouterLink} to="/artisans" variant="body2" underline="hover" sx={{ display: 'inline-block', mb: 1.5 }}>
          ← Artisans
        </Link>
      )}
      {children}
    </>
  )
}
