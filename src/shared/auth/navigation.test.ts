import { describe, expect, it } from 'vitest'
import { hasNotifications, navigationFor } from './navigation'

const labels = (roles: Parameters<typeof navigationFor>[0]) => navigationFor(roles).map((item) => `${item.label} ${item.to}`)

describe('Navigation selon les rôles de E10', () => {
  it('AC-55, AC-69 — ARTISAN : « Mes rendez-vous », « Mes disponibilités » (spec 008) puis « Mon profil » (spec 006) ; jamais « Artisans »', () => {
    expect(labels(['ARTISAN'])).toEqual(['Mes rendez-vous /my/appointments', 'Mes disponibilités /my/availability', 'Mon profil /my/profile'])
    expect(labels(['ARTISAN']).some((entry) => entry.endsWith('/artisans'))).toBe(false)
  })

  it('AC-38, AC-48 — une table rôle → entrées, union dédoublonnée pour plusieurs rôles', () => {
    expect(labels(['STORE'])).toEqual(['Interventions /interventions', 'Devis /quotes', 'Clients /customers', 'Artisans /artisans'])
    expect(labels(['ADMIN'])).toEqual(['Interventions /interventions', 'Devis /quotes', 'Clients /customers', 'Artisans /artisans'])
    expect(labels(['ARTISAN'])).toEqual(['Mes rendez-vous /my/appointments', 'Mes disponibilités /my/availability', 'Mon profil /my/profile'])
    expect(labels([])).toEqual([])
    // Spec 006 : les entrées de l'ARTISAN ont leurs propres adresses ; l'union les garde, après celles du magasin.
    expect(labels(['ARTISAN', 'STORE'])).toEqual(['Interventions /interventions', 'Devis /quotes', 'Clients /customers', 'Artisans /artisans', 'Mes rendez-vous /my/appointments', 'Mes disponibilités /my/availability', 'Mon profil /my/profile'])
  })

  it('AC-48 — « Clients » pour ADMIN et STORE seulement ; « Mes interventions » (espace client) pour CUSTOMER', () => {
    expect(labels(['CUSTOMER'])).toEqual(['Mes interventions /my/interventions', 'Mes devis /my/quotes'])
    expect(labels(['ARTISAN']).some((entry) => entry.startsWith('Clients'))).toBe(false)
    expect(labels(['CUSTOMER']).some((entry) => entry.startsWith('Clients'))).toBe(false)
  })

  it('AC-38, AC-57, AC-60 — spec 007 : « Devis » pour ADMIN et STORE, « Mes devis » pour CUSTOMER, rien pour ARTISAN', () => {
    expect(labels(['STORE']).filter((entry) => entry.includes('quotes'))).toEqual(['Devis /quotes'])
    expect(labels(['CUSTOMER']).filter((entry) => entry.includes('quotes'))).toEqual(['Mes devis /my/quotes'])
    expect(labels(['ARTISAN']).some((entry) => entry.includes('quotes'))).toBe(false)
  })
})

describe('Lien « Notifications » de la barre (spec 009)', () => {
  it('AC-71 — pour les quatre rôles (E36 à E38 leur sont ouverts) ; pas sans rôle', () => {
    for (const role of ['ADMIN', 'STORE', 'ARTISAN', 'CUSTOMER'] as const) expect(hasNotifications([role])).toBe(true)
    expect(hasNotifications([])).toBe(false)
  })
})
