import { describe, expect, it } from 'vitest'
import { hasNotifications, navigationFor } from './navigation'

const labels = (roles: Parameters<typeof navigationFor>[0]) => navigationFor(roles).map((item) => `${item.label} ${item.to}`)

describe('Navigation selon les rôles de E10', () => {
  it('AC-55, AC-69 — ARTISAN : « Mes rendez-vous », « Mes disponibilités » (spec 008) puis « Mon profil » (spec 006) ; jamais « Artisans »', () => {
    expect(labels(['ARTISAN'])).toEqual(['Mes rendez-vous /my/appointments', 'Mon planning /my/planning', 'Mes disponibilités /my/availability', 'Mon profil /my/profile'])
    expect(labels(['ARTISAN']).some((entry) => entry.endsWith('/artisans'))).toBe(false)
  })

  it('AC-38, AC-48 — une table rôle → entrées, union dédoublonnée pour plusieurs rôles', () => {
    // Spec 010 (AC-38 modifié) : « Tableau de bord » en tête, « Planning » après « Interventions ».
    expect(labels(['STORE'])).toEqual(['Tableau de bord /dashboard', 'Interventions /interventions', 'Planning /planning', 'Devis /quotes', 'Clients /customers', 'Artisans /artisans'])
    expect(labels(['ADMIN'])).toEqual(['Tableau de bord /dashboard', 'Interventions /interventions', 'Planning /planning', 'Devis /quotes', 'Clients /customers', 'Artisans /artisans'])
    expect(labels(['ARTISAN'])).toEqual(['Mes rendez-vous /my/appointments', 'Mon planning /my/planning', 'Mes disponibilités /my/availability', 'Mon profil /my/profile'])
    expect(labels([])).toEqual([])
    // Spec 006 : les entrées de l'ARTISAN ont leurs propres adresses ; l'union les garde, après celles du magasin.
    expect(labels(['ARTISAN', 'STORE'])).toEqual(['Tableau de bord /dashboard', 'Interventions /interventions', 'Planning /planning', 'Devis /quotes', 'Clients /customers', 'Artisans /artisans', 'Mes rendez-vous /my/appointments', 'Mon planning /my/planning', 'Mes disponibilités /my/availability', 'Mon profil /my/profile'])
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

describe('Accueil selon le rôle (spec 010)', () => {
  it('AC-80 — la première entrée de la navigation est l’accueil : « Tableau de bord » (ADMIN, STORE), « Mes rendez-vous » (ARTISAN), « Mes interventions » (CUSTOMER)', () => {
    expect(navigationFor(['ADMIN'])[0]?.to).toBe('/dashboard')
    expect(navigationFor(['STORE'])[0]?.to).toBe('/dashboard')
    expect(navigationFor(['ARTISAN'])[0]?.to).toBe('/my/appointments')
    expect(navigationFor(['CUSTOMER'])[0]?.to).toBe('/my/interventions')
  })

  it('AC-80 — « Planning » pour ADMIN et STORE, « Mon planning » pour ARTISAN, rien pour CUSTOMER', () => {
    expect(labels(['STORE']).filter((entry) => entry.includes('planning'))).toEqual(['Planning /planning'])
    expect(labels(['ARTISAN']).filter((entry) => entry.includes('planning'))).toEqual(['Mon planning /my/planning'])
    expect(labels(['CUSTOMER']).some((entry) => /planning|dashboard/.test(entry))).toBe(false)
    expect(labels(['ARTISAN']).some((entry) => entry.includes('dashboard'))).toBe(false)
  })
})

describe('Lien « Notifications » de la barre (spec 009)', () => {
  it('AC-71 — pour les quatre rôles (E36 à E38 leur sont ouverts) ; pas sans rôle', () => {
    for (const role of ['ADMIN', 'STORE', 'ARTISAN', 'CUSTOMER'] as const) expect(hasNotifications([role])).toBe(true)
    expect(hasNotifications([])).toBe(false)
  })
})
