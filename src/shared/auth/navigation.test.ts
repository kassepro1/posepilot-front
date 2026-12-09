import { describe, expect, it } from 'vitest'
import { navigationFor } from './navigation'

const labels = (roles: Parameters<typeof navigationFor>[0]) => navigationFor(roles).map((item) => `${item.label} ${item.to}`)

describe('Navigation selon les rôles de E10', () => {
  it('AC-55 — ARTISAN : « Mes rendez-vous » puis « Mon profil » (spec 006) ; jamais « Artisans »', () => {
    expect(labels(['ARTISAN'])).toEqual(['Mes rendez-vous /my/appointments', 'Mon profil /my/profile'])
    expect(labels(['ARTISAN']).some((entry) => entry.endsWith('/artisans'))).toBe(false)
  })

  it('AC-38, AC-48 — une table rôle → entrées, union dédoublonnée pour plusieurs rôles', () => {
    expect(labels(['STORE'])).toEqual(['Interventions /interventions', 'Clients /customers', 'Artisans /artisans'])
    expect(labels(['ADMIN'])).toEqual(['Interventions /interventions', 'Clients /customers', 'Artisans /artisans'])
    expect(labels(['ARTISAN'])).toEqual(['Mes rendez-vous /my/appointments', 'Mon profil /my/profile'])
    expect(labels([])).toEqual([])
    // Spec 006 : les entrées de l'ARTISAN ont leurs propres adresses ; l'union les garde, après celles du magasin.
    expect(labels(['ARTISAN', 'STORE'])).toEqual(['Interventions /interventions', 'Clients /customers', 'Artisans /artisans', 'Mes rendez-vous /my/appointments', 'Mon profil /my/profile'])
  })

  it('AC-48 — « Clients » pour ADMIN et STORE seulement ; « Mes interventions » (espace client) pour CUSTOMER', () => {
    expect(labels(['CUSTOMER'])).toEqual(['Mes interventions /my/interventions'])
    expect(labels(['ARTISAN']).some((entry) => entry.startsWith('Clients'))).toBe(false)
    expect(labels(['CUSTOMER']).some((entry) => entry.startsWith('Clients'))).toBe(false)
  })
})
