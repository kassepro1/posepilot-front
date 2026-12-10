import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { mockApi } from '../../../test/api'
import { availability, me, page, summary } from '../../../test/fixtures'
import { renderAt } from '../../../test/render'

const GET = 'GET /api/v1/artisans/1/availability'

describe('Mes disponibilités (espace intervenant)', () => {
  it('AC-69 — un ARTISAN lié : « Mes disponibilités » dans le menu ouvre l’écran de sa fiche (Me.artisanId)', async () => {
    const api = mockApi({ [GET]: availability, 'GET /api/v1/interventions': page([summary]) })
    const { user, router } = renderAt('/', { me: me.ARTISAN })

    const nav = await screen.findByRole('navigation', { name: 'Navigation principale' })
    await user.click(await within(nav).findByRole('link', { name: 'Mes disponibilités' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Mes disponibilités' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/my/availability')
    expect(screen.getByRole('checkbox', { name: 'Lundi matin' })).toBeChecked()
    expect(api.to(GET)).toHaveLength(1)
    // Vue de l'intervenant : pas de retour vers la fiche du magasin, et E16 n'est pas appelé pour un nom.
    expect(screen.queryByRole('link', { name: /^←/ })).not.toBeInTheDocument()
    expect(api.to('GET /api/v1/artisans/1')).toHaveLength(0)
    expect(document.title).toBe('Mes disponibilités · PosePilot')
  })

  it('AC-69 — sans fiche liée : l’invitation à saisir son code, lien vers « Mon profil », aucun appel', async () => {
    const api = mockApi({})
    renderAt('/my/availability', { me: me.ARTISAN_UNLINKED })

    expect(await screen.findByRole('heading', { level: 1, name: 'Mes disponibilités' })).toBeInTheDocument()
    expect(screen.getByText(/Votre compte n’est pas encore lié à une fiche d’intervenant/)).toBeInTheDocument()
    const links = screen.getAllByRole('link', { name: 'Mon profil' })
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/my/profile', '/my/profile']) // menu et invitation
    await waitFor(() => { expect(api.calls.filter((c) => c.path.includes('/availability'))).toHaveLength(0) })
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })
})
