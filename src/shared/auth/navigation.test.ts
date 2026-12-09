import { describe, expect, it } from 'vitest'
import { navigationFor } from './navigation'

const labels = (roles: Parameters<typeof navigationFor>[0]) => navigationFor(roles).map((item) => `${item.label} ${item.to}`)

describe('Navigation selon les rôles de E10', () => {
  it('AC-38, AC-48 — une table rôle → entrées, union dédoublonnée pour plusieurs rôles', () => {
    expect(labels(['STORE'])).toEqual(['Interventions /interventions', 'Clients /customers', 'Artisans /artisans'])
    expect(labels(['ADMIN'])).toEqual(['Interventions /interventions', 'Clients /customers', 'Artisans /artisans'])
    expect(labels(['ARTISAN'])).toEqual(['Mes interventions /interventions'])
    expect(labels([])).toEqual([])
    expect(labels(['ARTISAN', 'STORE'])).toEqual(['Interventions /interventions', 'Clients /customers', 'Artisans /artisans'])
  })

  it('AC-48 — « Clients » pour ADMIN et STORE seulement ; « Mes interventions » (espace client) pour CUSTOMER', () => {
    expect(labels(['CUSTOMER'])).toEqual(['Mes interventions /my/interventions'])
    expect(labels(['ARTISAN']).some((entry) => entry.startsWith('Clients'))).toBe(false)
    expect(labels(['CUSTOMER']).some((entry) => entry.startsWith('Clients'))).toBe(false)
  })
})
