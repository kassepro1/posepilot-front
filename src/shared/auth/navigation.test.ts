import { describe, expect, it } from 'vitest'
import { navigationFor } from './navigation'

const labels = (roles: Parameters<typeof navigationFor>[0]) => navigationFor(roles).map((item) => `${item.label} ${item.to}`)

describe('Navigation selon les rôles de E10', () => {
  it('AC-38 — une table rôle → entrées, union dédoublonnée pour plusieurs rôles', () => {
    expect(labels(['STORE'])).toEqual(['Interventions /interventions', 'Artisans /artisans'])
    expect(labels(['ADMIN'])).toEqual(['Interventions /interventions', 'Artisans /artisans'])
    expect(labels(['ARTISAN'])).toEqual(['Mes interventions /interventions'])
    expect(labels(['CUSTOMER'])).toEqual([])
    expect(labels([])).toEqual([])
    expect(labels(['ARTISAN', 'STORE'])).toEqual(['Interventions /interventions', 'Artisans /artisans'])
  })
})
