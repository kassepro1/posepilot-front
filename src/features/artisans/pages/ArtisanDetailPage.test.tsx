import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ARTISAN_ACTIONS, DOCUMENT_TYPES, ENGAGEMENT_TYPES, ONBOARDING_STATUSES, REQUIREMENTS } from '../../../shared/api/types'
import {
  ARTISAN_ACTION_LABELS,
  DOCUMENT_TYPE_LABELS,
  ENGAGEMENT_TYPE_LABELS,
  ONBOARDING_STATUS_LABELS,
  REQUIREMENT_LABELS,
} from '../../../shared/ui/labels'
import { json, mockApi, sequence } from '../../../test/api'
import { artisanProfile, invitation, me, problem } from '../../../test/fixtures'
import { renderAt } from '../../../test/render'

const PROFILE = 'GET /api/v1/artisans/1'
const APPROVE = 'POST /api/v1/artisans/1/onboarding/approve'
const REJECT = 'POST /api/v1/artisans/1/onboarding/reject'
const INVITE = 'POST /api/v1/artisans/1/invitation'

const underReview = { ...artisanProfile, onboardingStatus: 'UNDER_REVIEW', allowedActions: ['EDIT', 'APPROVE', 'REJECT'] } as const
const actions = () => screen.queryByRole('group', { name: 'Actions sur le dossier' })
const actionNames = () => {
  const group = actions()
  return group ? within(group).getAllByRole('button').map((b) => b.textContent) : []
}

describe('Fiche d’un artisan côté magasin', () => {
  it('AC-52 — profil, pièces (type, référence, expiration), ce qui manque en français, et les seules actions de allowedActions', async () => {
    mockApi({ [PROFILE]: { ...underReview, allowedActions: ['APPROVE', 'REJECT'], missingRequirements: ['INSURANCE', 'COMPANY_REGISTRATION'] } })
    renderAt('/artisans/1')

    expect(await screen.findByRole('heading', { level: 1, name: 'Atelier Martin' })).toBeInTheDocument()
    expect(screen.getByText('À contrôler')).toHaveClass('MuiChip-label')
    const profile = screen.getByRole('region', { name: 'Profil' })
    expect(within(profile).getByText('Auto-entrepreneur')).toBeInTheDocument()
    expect(within(profile).getByText('812 345 676 00017')).toBeInTheDocument()
    expect(within(profile).getByText('Cuisine')).toBeInTheDocument()
    expect(within(profile).getByText('06 12 34 56 78')).toBeInTheDocument()
    expect(within(profile).getByText('Lié')).toBeInTheDocument()

    const rows = within(screen.getByRole('table', { name: 'Pièces déclarées' })).getAllByRole('row').slice(1)
    expect(rows.map((row) => within(row).getAllByRole('cell').map((cell) => cell.textContent))).toEqual([
      ['Assurance décennale', 'AXA-2026-778899', '30/06/2027'],
      ['Extrait Kbis', 'RCS Lyon 812 345 676', '—'],
    ])
    const missing = screen.getByRole('list', { name: 'Ce qui manque au dossier' })
    expect(within(missing).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Une assurance décennale ou RC professionnelle en cours de validité',
      'Un extrait Kbis ou un avis de situation INSEE',
    ])
    expect(actionNames()).toEqual(['Valider', 'Refuser'])
    expect(screen.queryByRole('button', { name: 'Modifier' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: '← Artisans' })).toHaveAttribute('href', '/artisans')
  })

  it('AC-52 — « Valider » envoie la version de la fiche affichée ; la fiche renvoyée remplace l’affichage', async () => {
    const approved = { ...underReview, onboardingStatus: 'ACTIVE', version: 4, allowedActions: ['EDIT'] }
    const api = mockApi({ [PROFILE]: underReview, [APPROVE]: approved })
    const { user } = renderAt('/artisans/1')

    await user.click(await screen.findByRole('button', { name: 'Valider' }))

    expect(await screen.findByText('Validé')).toHaveClass('MuiChip-label')
    expect(api.to(APPROVE).map((c) => c.body)).toEqual([{ version: 3 }])
    expect(actions()).not.toBeInTheDocument()
    expect(api.to(PROFILE)).toHaveLength(1) // la réponse fait foi : pas de relecture
  })

  it('AC-52 — « Refuser » ouvre un motif obligatoire (10 à 500 caractères) contrôlé avant envoi, puis POST reject avec version et motif', async () => {
    const rejected = { ...underReview, onboardingStatus: 'REJECTED', version: 4, rejectionReason: 'Attestation d’assurance expirée.', allowedActions: ['EDIT'] }
    const api = mockApi({ [PROFILE]: underReview, [REJECT]: rejected })
    const { user } = renderAt('/artisans/1')

    await user.click(await screen.findByRole('button', { name: 'Refuser' }))
    const reason = screen.getByLabelText('Motif du refus')
    expect(reason).toHaveFocus()
    await user.click(screen.getByRole('button', { name: 'Confirmer le refus' }))
    expect(reason).toHaveAccessibleDescription('Le motif est obligatoire.')
    expect(reason).toHaveAttribute('aria-invalid', 'true')
    await user.type(reason, 'Trop bref')
    await user.click(screen.getByRole('button', { name: 'Confirmer le refus' }))
    expect(reason).toHaveAccessibleDescription('Le motif fait de 10 à 500 caractères.')
    expect(api.to(REJECT)).toHaveLength(0)

    await user.clear(reason)
    await user.type(reason, '  Attestation d’assurance expirée.  ')
    await user.click(screen.getByRole('button', { name: 'Confirmer le refus' }))

    expect(await screen.findByText('Refusé')).toHaveClass('MuiChip-label')
    expect(api.to(REJECT).map((c) => c.body)).toEqual([{ version: 3, reason: 'Attestation d’assurance expirée.' }])
    expect(screen.getByRole('alert')).toHaveTextContent('Dossier refusé : Attestation d’assurance expirée.')
    expect(screen.queryByLabelText('Motif du refus')).not.toBeInTheDocument()
  })

  it('AC-52 — refus : un 400 errors[] sur reason s’affiche sous le champ motif', async () => {
    const refusal = problem(400, 'VALIDATION_ERROR', 'La requête est invalide.', '/api/v1/artisans/1/onboarding/reject', [{ field: 'reason', message: 'Le motif est trop long.' }])
    mockApi({ [PROFILE]: underReview, [REJECT]: json(refusal, 400) })
    const { user } = renderAt('/artisans/1')

    await user.click(await screen.findByRole('button', { name: 'Refuser' }))
    await user.type(screen.getByLabelText('Motif du refus'), 'Pièces illisibles, à refaire.')
    await user.click(screen.getByRole('button', { name: 'Confirmer le refus' }))

    await waitFor(() => { expect(screen.getByLabelText('Motif du refus')).toHaveAccessibleDescription('Le motif est trop long.') })
  })

  it('AC-52 — 409 STALE_VERSION : « La fiche a été modifiée entre-temps » et « Recharger » relit la fiche ; jamais de réessai seul', async () => {
    const stale = problem(409, 'STALE_VERSION', 'La fiche a changé.', '/api/v1/artisans/1/onboarding/approve')
    const api = mockApi({ [PROFILE]: sequence(underReview, { ...underReview, version: 5 }), [APPROVE]: json(stale, 409) })
    const { user } = renderAt('/artisans/1')

    await user.click(await screen.findByRole('button', { name: 'Valider' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('La fiche a été modifiée entre-temps.')
    expect(api.to(APPROVE)).toHaveLength(1)

    await user.click(screen.getByRole('button', { name: 'Recharger' }))
    await waitFor(() => { expect(api.to(PROFILE)).toHaveLength(2) })
    await waitFor(() => { expect(screen.queryByRole('alert')).not.toBeInTheDocument() })
    await user.click(screen.getByRole('button', { name: 'Valider' }))
    await waitFor(() => { expect(api.to(APPROVE).at(-1)?.body).toEqual({ version: 5 }) })
  })

  it('AC-52 — 409 ONBOARDING_INCOMPLETE ou ONBOARDING_TRANSITION_NOT_ALLOWED : le detail de l’API s’affiche', async () => {
    const incomplete = problem(409, 'ONBOARDING_INCOMPLETE', 'Il manque : assurance.', '/api/v1/artisans/1/onboarding/approve')
    const notAllowed = problem(409, 'ONBOARDING_TRANSITION_NOT_ALLOWED', 'Le dossier n’est plus à contrôler.', '/api/v1/artisans/1/onboarding/reject')
    mockApi({ [PROFILE]: underReview, [APPROVE]: json(incomplete, 409), [REJECT]: json(notAllowed, 409) })
    const { user } = renderAt('/artisans/1')

    await user.click(await screen.findByRole('button', { name: 'Valider' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Il manque : assurance.')

    await user.click(screen.getByRole('button', { name: 'Refuser' }))
    await user.type(screen.getByLabelText('Motif du refus'), 'Pièces illisibles, à refaire.')
    await user.click(screen.getByRole('button', { name: 'Confirmer le refus' }))
    expect(await screen.findByText('Le dossier n’est plus à contrôler.')).toBeInTheDocument()
  })

  it('AC-52 — un double clic sur « Valider » n’envoie qu’une requête ; les actions restent désactivées pendant l’envoi', async () => {
    const api = mockApi({ [PROFILE]: underReview, [APPROVE]: () => new Promise<Response>(() => undefined) })
    const { user } = renderAt('/artisans/1', { clickThroughDisabled: true })

    await user.dblClick(await screen.findByRole('button', { name: 'Valider' }))
    await new Promise((resolve) => setTimeout(resolve, 20))

    expect(api.to(APPROVE)).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Validation…' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Refuser' })).toBeDisabled()
  })
})

describe('Code d’invitation', () => {
  const invited = { ...artisanProfile, engagementType: 'EMPLOYEE', siret: null, onboardingStatus: 'INVITED', linked: false, documents: [], allowedActions: ['EDIT', 'INVITE'] } as const

  /** Tout ce que l'application pourrait avoir gardé : stockages, URL, caches TanStack (requêtes et mutations). */
  function traces(router: ReturnType<typeof renderAt>['router'], queryClient: ReturnType<typeof renderAt>['queryClient']) {
    /* eslint-disable no-restricted-properties -- le test inspecte justement les stockages du navigateur */
    return JSON.stringify([
      Object.entries(window.localStorage),
      Object.entries(window.sessionStorage),
      router.state.location,
      window.location.href,
      queryClient.getQueryCache().getAll().map((q) => q.state.data),
      queryClient.getMutationCache().getAll().map((m) => m.state),
    ])
    /* eslint-enable no-restricted-properties */
  }

  it('AC-51 — « Générer un code d’invitation » : POST, code affiché une fois avec sa date de fin et l’avertissement ; copiable', async () => {
    const api = mockApi({ [PROFILE]: invited, [INVITE]: json(invitation, 201) })
    const { user } = renderAt('/artisans/1')

    expect(await screen.findByText('Non lié')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Générer un code d’invitation' }))

    const panel = await screen.findByRole('region', { name: 'Code d’invitation' })
    expect(within(panel).getByText('Q7M2-K9XD-4TPA-W3HC-N8RZ-5LVB')).toBeInTheDocument()
    expect(panel).toHaveTextContent('Valable jusqu’au 16/12/2026 10:00.')
    expect(panel).toHaveTextContent('Ce code ne s’affichera qu’une fois.')
    expect(api.to(INVITE)).toHaveLength(1)
    expect(api.to(INVITE)[0]?.body).toBeUndefined()

    await user.click(within(panel).getByRole('button', { name: 'Copier le code' }))
    expect(await navigator.clipboard.readText()).toBe('Q7M2-K9XD-4TPA-W3HC-N8RZ-5LVB')
    expect(within(panel).getByRole('status')).toHaveTextContent('Code copié.')
  })

  it('AC-51 — sans presse-papiers (HTTP hors localhost : navigator.clipboard absent), « Copier le code » ne lève rien et invite à sélectionner le code', async () => {
    mockApi({ [PROFILE]: invited, [INVITE]: json(invitation, 201) })
    const { user } = renderAt('/artisans/1')
    await user.click(await screen.findByRole('button', { name: 'Générer un code d’invitation' }))
    const panel = await screen.findByRole('region', { name: 'Code d’invitation' })
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })

    await user.click(within(panel).getByRole('button', { name: 'Copier le code' }))

    expect(within(panel).getByRole('status')).toHaveTextContent('Copie impossible : sélectionnez le code pour le copier.')
    expect(within(panel).getByText(invitation.invitationCode)).toBeInTheDocument()
  })

  it('AC-51 — le code n’est écrit ni dans un stockage, ni dans l’URL, ni dans un cache ; quitter la page le fait disparaître', async () => {
    mockApi({ [PROFILE]: invited, [INVITE]: json(invitation, 201), 'GET /api/v1/artisans': [invited] })
    const { user, router, queryClient } = renderAt('/artisans/1')

    await user.click(await screen.findByRole('button', { name: 'Générer un code d’invitation' }))
    await screen.findByText(invitation.invitationCode)
    expect(traces(router, queryClient)).not.toContain('Q7M2')

    await user.click(screen.getByRole('link', { name: '← Artisans' }))
    await screen.findByRole('heading', { level: 1, name: 'Artisans' })
    await user.click(screen.getByRole('link', { name: 'Atelier Martin' }))
    await screen.findByRole('heading', { level: 1, name: 'Atelier Martin' })
    expect(screen.queryByText(invitation.invitationCode)).not.toBeInTheDocument()
    await waitFor(() => { expect(traces(router, queryClient)).not.toContain('Q7M2') })
  })

  it('AC-51 — 409 ACCOUNT_ALREADY_LINKED : le detail s’affiche, aucun code', async () => {
    const linked = problem(409, 'ACCOUNT_ALREADY_LINKED', 'Cette fiche est déjà liée à un compte.', '/api/v1/artisans/1/invitation')
    mockApi({ [PROFILE]: invited, [INVITE]: json(linked, 409) })
    const { user } = renderAt('/artisans/1')

    await user.click(await screen.findByRole('button', { name: 'Générer un code d’invitation' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Cette fiche est déjà liée à un compte.')
    expect(screen.queryByRole('region', { name: 'Code d’invitation' })).not.toBeInTheDocument()
  })
})

describe('Rien que ce que l’API permet (spec 006)', () => {
  it('AC-56 — allowedActions [] : aucun bouton d’action, même pour un ADMIN', async () => {
    mockApi({ [PROFILE]: { ...underReview, allowedActions: [] } })
    renderAt('/artisans/1', { me: me.ADMIN })

    expect(await screen.findByRole('heading', { level: 1, name: 'Atelier Martin' })).toBeInTheDocument()
    expect(within(screen.getByRole('main')).queryAllByRole('button')).toHaveLength(0)
    expect(screen.queryByRole('form')).not.toBeInTheDocument()
    expect(document.querySelectorAll('main input, main select, main textarea')).toHaveLength(0)
  })

  it('AC-56 — 404 sur une fiche : l’écran « introuvable », aucune donnée', async () => {
    const notFound = problem(404, 'NOT_FOUND', 'Artisan introuvable.', '/api/v1/artisans/2')
    mockApi({ 'GET /api/v1/artisans/2': json(notFound, 404) })
    renderAt('/artisans/2')

    expect(await screen.findByRole('alert')).toHaveTextContent('Artisan introuvable.')
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument()
  })

  it('AC-56 — EngagementType, OnboardingStatus, DocumentType, Requirement et ArtisanAction ont chacun leur table complète', () => {
    const tables = [
      [ENGAGEMENT_TYPES, ENGAGEMENT_TYPE_LABELS],
      [ONBOARDING_STATUSES, ONBOARDING_STATUS_LABELS],
      [DOCUMENT_TYPES, DOCUMENT_TYPE_LABELS],
      [REQUIREMENTS, REQUIREMENT_LABELS],
      [ARTISAN_ACTIONS, ARTISAN_ACTION_LABELS],
    ] as const
    for (const [values, labels] of tables) {
      expect(Object.keys(labels).sort()).toEqual([...values].sort())
      for (const label of Object.values(labels)) expect(label).toMatch(/^\S.*\S$/)
    }
  })

  it('AC-56 — un nom d’artisan ou une référence de pièce contenant du HTML s’affiche en texte', async () => {
    const html = '<img src=x onerror=alert(1)>'
    mockApi({ [PROFILE]: { ...artisanProfile, name: html, documents: [{ type: 'KBIS', reference: html, expiresOn: null }] } })
    renderAt('/artisans/1')

    expect(await screen.findByRole('heading', { level: 1, name: html })).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: html })).toBeInTheDocument()
    expect(document.querySelector('main img')).toBeNull()
  })
})

describe('Lien vers les disponibilités (spec 008)', () => {
  it('AC-69 — la fiche d’un artisan porte un lien « Disponibilités » vers l’écran de cet artisan', async () => {
    mockApi({ [PROFILE]: underReview, 'GET /api/v1/artisans/1/availability': { version: 3, weekly: [], unavailabilities: [] } })
    const { user, router } = renderAt('/artisans/1')

    const link = await screen.findByRole('link', { name: 'Disponibilités' })
    expect(link).toHaveAttribute('href', '/artisans/1/availability')
    await user.click(link)

    expect(await screen.findByRole('heading', { level: 1, name: 'Disponibilités' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/artisans/1/availability')
  })

  it('AC-69 — « Mon profil » n’a pas ce lien : l’intervenant a « Mes disponibilités » dans son menu', async () => {
    mockApi({ [PROFILE]: artisanProfile })
    renderAt('/my/profile', { me: me.ARTISAN })

    expect(await screen.findByRole('heading', { level: 1, name: 'Mon profil' })).toBeInTheDocument()
    expect(within(screen.getByRole('main')).queryByRole('link', { name: 'Disponibilités' })).not.toBeInTheDocument()
  })
})
