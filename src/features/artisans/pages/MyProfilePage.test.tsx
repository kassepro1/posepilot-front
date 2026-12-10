import { cleanup, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DOCUMENT_TYPES } from '../../../shared/api/types'
import { json, mockApi, sequence } from '../../../test/api'
import { artisanProfile, me, problem } from '../../../test/fixtures'
import { renderAt } from '../../../test/render'

const LINK = 'POST /api/v1/me/artisan-link'
const PROFILE = 'GET /api/v1/artisans/1'
const UPDATE = 'PUT /api/v1/artisans/1'
const SUBMIT = 'POST /api/v1/artisans/1/onboarding/submit'
const insurancePut = 'PUT /api/v1/artisans/1/documents/DECENNIAL_INSURANCE'
const kbisDelete = 'DELETE /api/v1/artisans/1/documents/KBIS'
const CODE = 'Q7M2-K9XD-4TPA-W3HC-N8RZ-5LVB'

const pending = {
  ...artisanProfile,
  onboardingStatus: 'DOCUMENTS_PENDING',
  documents: [{ type: 'KBIS', reference: 'RCS Lyon 812 345 676', expiresOn: null }],
  missingRequirements: ['INSURANCE'],
  allowedActions: ['EDIT'],
} as const
const documentForm = () => screen.getByRole('form', { name: 'Déclarer une pièce' })

describe('Mon profil : lier son compte', () => {
  it('AC-53 — compte non lié : un seul formulaire « Code d’invitation » ; code vide : message, aucune requête', async () => {
    const api = mockApi({})
    const { user } = renderAt('/my/profile', { me: me.ARTISAN_UNLINKED })

    expect(await screen.findByRole('heading', { level: 1, name: 'Mon profil' })).toBeInTheDocument()
    expect(document.querySelectorAll('main input, main select, main textarea')).toHaveLength(1)
    await user.click(screen.getByRole('button', { name: 'Lier mon compte' }))
    expect(screen.getByLabelText('Code d’invitation')).toHaveAccessibleDescription('Saisissez le code d’invitation.')
    expect(screen.getByLabelText('Code d’invitation')).toHaveFocus()
    expect(api.to(LINK)).toHaveLength(0)
  })

  it('AC-53 — POST /me/artisan-link ; succès : Me est relu et le profil s’affiche ; le code n’est gardé nulle part', async () => {
    const linked = { ...me.ARTISAN_UNLINKED, artisanId: 1 }
    const api = mockApi({ [LINK]: linked, [PROFILE]: { ...pending, missingRequirements: ['INSURANCE', 'COMPANY_REGISTRATION'] } })
    const { user, router, queryClient } = renderAt('/my/profile', { me: me.ARTISAN_UNLINKED })

    await user.type(await screen.findByLabelText('Code d’invitation'), ` ${CODE} `)
    await user.click(screen.getByRole('button', { name: 'Lier mon compte' }))

    expect(await screen.findByText('Pièces attendues')).toHaveClass('MuiChip-label')
    expect(api.to(LINK).map((c) => c.body)).toEqual([{ invitationCode: CODE }])
    expect(queryClient.getQueryData(['me'])).toEqual(linked)
    expect(screen.queryByLabelText('Code d’invitation')).not.toBeInTheDocument()
    /* eslint-disable no-restricted-properties -- le test inspecte justement les stockages du navigateur */
    await waitFor(() => {
      expect(JSON.stringify([
        Object.entries(window.localStorage), Object.entries(window.sessionStorage), router.state.location,
        queryClient.getQueryCache().getAll().map((q) => q.state.data), queryClient.getMutationCache().getAll().map((m) => m.state),
      ])).not.toContain('Q7M2')
    })
    /* eslint-enable no-restricted-properties */
  })

  it('AC-53 — 400 INVITATION_INVALID : detail sous le champ ; 409 ACCOUNT_ALREADY_LINKED : detail affiché', async () => {
    const invalid = problem(400, 'INVITATION_INVALID', 'Ce code d’invitation est inconnu, expiré ou déjà utilisé.', '/api/v1/me/artisan-link')
    const already = problem(409, 'ACCOUNT_ALREADY_LINKED', 'Votre compte est déjà lié à une fiche.', '/api/v1/me/artisan-link')
    mockApi({ [LINK]: sequence(json(invalid, 400), json(already, 409)) })
    const { user } = renderAt('/my/profile', { me: me.ARTISAN_UNLINKED })

    const field = await screen.findByLabelText('Code d’invitation')
    await user.type(field, 'AAAA-BBBB')
    await user.click(screen.getByRole('button', { name: 'Lier mon compte' }))
    await waitFor(() => { expect(field).toHaveAccessibleDescription('Ce code d’invitation est inconnu, expiré ou déjà utilisé.') })
    expect(field).toHaveAttribute('aria-invalid', 'true')
    expect(field).toHaveValue('AAAA-BBBB')

    await user.click(screen.getByRole('button', { name: 'Lier mon compte' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Votre compte est déjà lié à une fiche.')
  })
})

describe('Mon profil : compléter et soumettre son dossier', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-09T10:00:00') }) })
  afterEach(() => { vi.useRealTimers() })

  it('AC-54 — DOCUMENTS_PENDING + EDIT : statut, ce qui manque, « Modifier » et le formulaire des pièces (tous les types du contrat)', async () => {
    mockApi({ [PROFILE]: pending })
    renderAt('/my/profile', { me: me.ARTISAN })

    expect(await screen.findByRole('heading', { level: 1, name: 'Mon profil' })).toBeInTheDocument()
    expect(screen.getByText('Pièces attendues')).toHaveClass('MuiChip-label')
    expect(within(screen.getByRole('list', { name: 'Ce qui manque au dossier' })).getByRole('listitem')).toHaveTextContent('Une assurance décennale ou RC professionnelle en cours de validité')
    expect(screen.getByRole('button', { name: 'Modifier' })).toBeInTheDocument()
    const type = within(documentForm()).getByLabelText('Type de pièce')
    expect([...type.querySelectorAll('option')].map((o) => o.textContent)).toEqual([
      'Choisir une pièce', 'Assurance décennale', 'Responsabilité civile professionnelle', 'Extrait Kbis', 'Avis de situation INSEE', 'Contrat de travail',
    ])
    expect(screen.queryByRole('button', { name: 'Soumettre mon dossier' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: '← Artisans' })).not.toBeInTheDocument()
  })

  it('AC-54 — employé : le front ne filtre pas les pièces selon l’engagement, tous les DocumentType sont proposés (missingRequirements guide)', async () => {
    mockApi({ [PROFILE]: { ...pending, engagementType: 'EMPLOYEE', siret: null, documents: [] } })
    renderAt('/my/profile', { me: me.ARTISAN })

    const type = within(await screen.findByRole('form', { name: 'Déclarer une pièce' })).getByLabelText('Type de pièce')
    expect([...type.querySelectorAll('option')].map((o) => o.getAttribute('value'))).toEqual(['', ...DOCUMENT_TYPES])
  })

  it('AC-54 — aucune table « pièces par type d’engagement » dans le code : c’est l’API qui dit ce qui manque', () => {
    const sources = import.meta.glob(['/src/**/*.{ts,tsx}', '!/src/**/*.test.{ts,tsx}'], { query: '?raw', import: 'default', eager: true })
    for (const [file, source] of Object.entries(sources)) {
      expect(source, file).not.toMatch(/DOCUMENT_TYPES_BY|BY_ENGAGEMENT/)
    }
  })

  it('AC-54 — assurance sans date ou à date passée : message sous le champ, aucune requête ; valide : PUT avec version, la fiche renvoyée s’affiche', async () => {
    const saved = { ...pending, version: 4, missingRequirements: [], documents: [...pending.documents, { type: 'DECENNIAL_INSURANCE', reference: 'AXA-2026-778899', expiresOn: '2027-06-30' }] }
    const api = mockApi({ [PROFILE]: pending, [insurancePut]: saved, [kbisDelete]: { ...saved, version: 5, documents: saved.documents.slice(1) } })
    const { user } = renderAt('/my/profile', { me: me.ARTISAN })

    const form = await screen.findByRole('form', { name: 'Déclarer une pièce' })
    await user.selectOptions(within(form).getByLabelText('Type de pièce'), 'Assurance décennale')
    await user.type(within(form).getByLabelText('Référence'), 'AXA-2026-778899')
    await user.click(within(form).getByRole('button', { name: 'Enregistrer la pièce' }))
    const expiry = within(form).getByLabelText('Date d’expiration')
    expect(expiry).toHaveAccessibleDescription('La date d’expiration est obligatoire pour une assurance.')
    expect(expiry).toHaveFocus()
    await user.type(expiry, '2026-12-09')
    await user.click(within(form).getByRole('button', { name: 'Enregistrer la pièce' }))
    expect(expiry).toHaveAccessibleDescription('La date d’expiration doit être postérieure à aujourd’hui.')
    expect(api.calls.filter((c) => c.method === 'PUT')).toHaveLength(0)

    await user.clear(expiry)
    await user.type(expiry, '2027-06-30')
    await user.click(within(form).getByRole('button', { name: 'Enregistrer la pièce' }))

    const table = await screen.findByRole('table', { name: 'Pièces déclarées' })
    await within(table).findByText('AXA-2026-778899')
    expect(api.to(insurancePut).map((c) => c.body)).toEqual([{ reference: 'AXA-2026-778899', expiresOn: '2027-06-30', version: 3 }])
    expect(screen.queryByRole('list', { name: 'Ce qui manque au dossier' })).not.toBeInTheDocument()

    // La version suivante est celle de la fiche renvoyée : retirer le Kbis envoie version=4.
    await user.click(within(table).getByRole('button', { name: 'Retirer Extrait Kbis' }))
    await waitFor(() => { expect(api.to(kbisDelete)).toHaveLength(1) })
    expect(api.to(kbisDelete)[0]?.search.toString()).toBe('version=4')
    await waitFor(() => { expect(within(table).queryByText('RCS Lyon 812 345 676')).not.toBeInTheDocument() })
  })

  it('AC-54 — pièce refusée par l’API (400 errors[]) : message sous le champ ; pièce sans expiration envoyée avec expiresOn null', async () => {
    const refusal = problem(400, 'VALIDATION_ERROR', 'La requête est invalide.', '/api/v1/artisans/1/documents/INSEE_NOTICE', [{ field: 'reference', message: 'La référence est trop longue.' }])
    const api = mockApi({ [PROFILE]: pending, 'PUT /api/v1/artisans/1/documents/INSEE_NOTICE': json(refusal, 400) })
    const { user } = renderAt('/my/profile', { me: me.ARTISAN })

    const form = await screen.findByRole('form', { name: 'Déclarer une pièce' })
    await user.selectOptions(within(form).getByLabelText('Type de pièce'), 'Avis de situation INSEE')
    await user.type(within(form).getByLabelText('Référence'), 'INSEE 812345676')
    await user.click(within(form).getByRole('button', { name: 'Enregistrer la pièce' }))

    await waitFor(() => { expect(within(form).getByLabelText('Référence')).toHaveAccessibleDescription('La référence est trop longue.') })
    expect(api.to('PUT /api/v1/artisans/1/documents/INSEE_NOTICE')[0]?.body).toEqual({ reference: 'INSEE 812345676', expiresOn: null, version: 3 })
  })

  it('AC-54 — « Modifier » : mêmes champs et contrôles qu’à l’invitation ; PUT avec version', async () => {
    const api = mockApi({ [PROFILE]: pending, [UPDATE]: { ...pending, version: 4, trades: ['KITCHEN', 'FLOORING'] } })
    const { user } = renderAt('/my/profile', { me: me.ARTISAN })

    await user.click(await screen.findByRole('button', { name: 'Modifier' }))
    const siret = screen.getByLabelText('SIRET')
    expect(siret).toHaveValue('81234567600017')
    expect(screen.getByRole('checkbox', { name: 'Cuisine' })).toBeChecked()
    await user.clear(siret)
    await user.type(siret, '81234567600018')
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect(siret).toHaveAccessibleDescription('Ce SIRET n’est pas valide : la clé de contrôle ne correspond pas.')
    expect(api.to(UPDATE)).toHaveLength(0)

    await user.clear(siret)
    await user.type(siret, '81234567600017')
    await user.click(screen.getByRole('checkbox', { name: 'Revêtement de sol' }))
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))

    await waitFor(() => { expect(screen.queryByLabelText('SIRET')).not.toBeInTheDocument() })
    expect(api.to(UPDATE).map((c) => c.body)).toEqual([
      { name: 'Atelier Martin', trades: ['KITCHEN', 'FLOORING'], phone: '0612345678', engagementType: 'SELF_EMPLOYED', siret: '81234567600017', version: 3 },
    ])
    expect(within(screen.getByRole('region', { name: 'Profil' })).getByText('Cuisine, Revêtement de sol')).toBeInTheDocument()
  })

  it('AC-54 — SUBMIT : « Soumettre mon dossier » envoie la version ; la fiche UNDER_REVIEW sans action passe en lecture seule', async () => {
    const submitted = { ...pending, onboardingStatus: 'UNDER_REVIEW', version: 4, missingRequirements: [], allowedActions: [] }
    const api = mockApi({ [PROFILE]: { ...pending, missingRequirements: [], allowedActions: ['EDIT', 'SUBMIT'] }, [SUBMIT]: submitted })
    const { user } = renderAt('/my/profile', { me: me.ARTISAN })

    await user.click(await screen.findByRole('button', { name: 'Soumettre mon dossier' }))

    expect(await screen.findByText('À contrôler')).toHaveClass('MuiChip-label')
    expect(api.to(SUBMIT).map((c) => c.body)).toEqual([{ version: 3 }])
    expect(within(screen.getByRole('main')).queryAllByRole('button')).toHaveLength(0)
    expect(document.querySelectorAll('main input, main select, main textarea')).toHaveLength(0)
  })

  it('AC-54 — UNDER_REVIEW ou ACTIVE avec allowedActions [] : tout est en lecture seule', async () => {
    for (const onboardingStatus of ['UNDER_REVIEW', 'ACTIVE'] as const) {
      mockApi({ [PROFILE]: { ...pending, onboardingStatus, allowedActions: [] } })
      renderAt('/my/profile', { me: me.ARTISAN })
      await screen.findByRole('heading', { level: 1, name: 'Mon profil' })
      expect(within(screen.getByRole('main')).queryAllByRole('button')).toHaveLength(0)
      expect(screen.queryByRole('form', { name: 'Déclarer une pièce' })).not.toBeInTheDocument()
      cleanup()
    }
  })

  it('AC-54 — REJECTED : le motif du refus est affiché en tête', async () => {
    mockApi({ [PROFILE]: { ...pending, onboardingStatus: 'REJECTED', rejectionReason: 'Attestation d’assurance expirée.', allowedActions: ['EDIT', 'SUBMIT'] } })
    renderAt('/my/profile', { me: me.ARTISAN })

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Dossier refusé : Attestation d’assurance expirée.')
    expect(alert.compareDocumentPosition(screen.getByRole('region', { name: 'Profil' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})
