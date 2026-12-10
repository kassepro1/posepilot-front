import { ROLES, type Role } from '../api/types'

export interface NavItem {
  to: string
  label: string
}

const interventions: NavItem = { to: '/interventions', label: 'Interventions' }
const customers: NavItem = { to: '/customers', label: 'Clients' }
const artisans: NavItem = { to: '/artisans', label: 'Artisans' }
const quotes: NavItem = { to: '/quotes', label: 'Devis' } // spec 007
const dashboard: NavItem = { to: '/dashboard', label: 'Tableau de bord' } // spec 010
const planning: NavItem = { to: '/planning', label: 'Planning' } // spec 010

/**
 * Entrées de menu par rôle reçu de E10 (AGENTS.md §4 quinquies). C'est de l'affichage : la table dit
 * quoi montrer, l'API dit quoi permettre (une URL saisie à la main reçoit son refus). La première entrée
 * est l'accueil (`HomePage`, spec 010 AC-80) : une seule table décide du menu et de l'accueil.
 */
const NAVIGATION: Record<Role, NavItem[]> = {
  ADMIN: [dashboard, interventions, planning, quotes, customers, artisans],
  STORE: [dashboard, interventions, planning, quotes, customers, artisans],
  // Espace intervenant (spec 006) ; son planning (spec 010) ; ses disponibilités (spec 008).
  ARTISAN: [
    { to: '/my/appointments', label: 'Mes rendez-vous' },
    { to: '/my/planning', label: 'Mon planning' },
    { to: '/my/availability', label: 'Mes disponibilités' },
    { to: '/my/profile', label: 'Mon profil' },
  ],
  // Espace client (spec 005) ; ses devis (spec 007).
  CUSTOMER: [{ to: '/my/interventions', label: 'Mes interventions' }, { to: '/my/quotes', label: 'Mes devis' }],
}

/** Union des entrées des rôles, dédoublonnée par adresse ; le rôle le plus large l'emporte (ordre de `ROLES`). */
export function navigationFor(roles: readonly Role[]): NavItem[] {
  const items = new Map<string, NavItem>()
  for (const role of ROLES) {
    if (!roles.includes(role)) continue
    for (const item of NAVIGATION[role]) if (!items.has(item.to)) items.set(item.to, item)
  }
  return [...items.values()]
}

/** Lien « Notifications » de la barre (spec 009) : E36 à E38 sont ouverts aux quatre rôles (contrat §6.3), à personne sans rôle. */
const NOTIFIED: Record<Role, boolean> = { ADMIN: true, STORE: true, ARTISAN: true, CUSTOMER: true }

export const hasNotifications = (roles: readonly Role[]) => roles.some((role) => NOTIFIED[role])
