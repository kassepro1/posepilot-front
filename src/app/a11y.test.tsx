import { cleanup, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { mockApi } from '../test/api'
import { artisan, customer, page, summary, toSchedule } from '../test/fixtures'
import { renderAt } from '../test/render'

const controls = () => [...document.querySelectorAll('input, select')]

describe('Accessibilité des champs', () => {
  it('AC-33 — chaque champ de la liste, des artisans et de la planification a un nom accessible', async () => {
    mockApi({
      'GET /api/v1/interventions': page([summary]),
      'GET /api/v1/artisans': [artisan],
      'GET /api/v1/interventions/3': toSchedule,
    })
    renderAt('/interventions')
    await screen.findByText('INT-2026-0003')
    expect(controls()).toHaveLength(5)
    for (const control of controls()) expect(control).toHaveAccessibleName()
    cleanup()

    renderAt('/artisans')
    await screen.findByRole('cell', { name: 'Atelier Martin' })
    for (const control of controls()) expect(control).toHaveAccessibleName()
    cleanup()

    const { user } = renderAt('/interventions/3')
    await user.click(await screen.findByRole('button', { name: 'Planifier' }))
    expect(controls()).toHaveLength(3)
    for (const control of controls()) expect(control).toHaveAccessibleName()
  })

  it('AC-44, AC-45 — chaque champ des écrans clients, fiche en modification et nouvelle intervention a un nom accessible', async () => {
    mockApi({ 'GET /api/v1/customers': page([customer]), 'GET /api/v1/customers/4': customer, 'GET /api/v1/interventions': page([]) })
    renderAt('/customers')
    await screen.findByRole('link', { name: 'Mme Durand' })
    expect(controls()).toHaveLength(5)
    for (const control of controls()) expect(control).toHaveAccessibleName()
    cleanup()

    const card = renderAt('/customers/4')
    await card.user.click(await screen.findByRole('button', { name: 'Modifier' }))
    expect(controls()).toHaveLength(4)
    for (const control of controls()) expect(control).toHaveAccessibleName()
    cleanup()

    const { user } = renderAt('/interventions/new')
    await screen.findByRole('option', { name: /Mme Durand/ })
    await user.click(screen.getByRole('button', { name: 'Nouveau client' }))
    expect(controls()).toHaveLength(8)
    for (const control of controls()) expect(control).toHaveAccessibleName()
  })
})

