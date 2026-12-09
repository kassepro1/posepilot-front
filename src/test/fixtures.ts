// Réponses simulées tirées des exemples du contrat (docs/contrat-api.md, version 3), sans champ inventé.
import type { Artisan, Customer, Me, Page, ProblemDetail } from '../shared/api/types'
import type { Hold, InterventionDetail, InterventionSummary } from '../features/interventions/types'

export const artisan: Artisan = { id: 1, name: 'Atelier Martin', trade: 'KITCHEN', phone: '0612345678', active: true }

export const summary: InterventionSummary = {
  id: 3,
  reference: 'INT-2026-0003',
  customerId: 4,
  customerName: 'Mme Durand',
  address: '12 rue des Lilas, 69003 Lyon',
  trade: 'KITCHEN',
  status: 'SCHEDULED',
  scheduledDate: '2026-12-15',
  slot: 'MORNING',
  artisan: { id: 1, name: 'Atelier Martin' },
  createdAt: '2026-12-01T09:30:00Z',
}

export const detail: InterventionDetail = {
  ...summary,
  version: 4,
  allowedTransitions: ['IN_PROGRESS', 'TO_SCHEDULE', 'CANCELLED'],
  history: [{ from: 'TO_SCHEDULE', to: 'SCHEDULED', at: '2026-12-02T14:05:00Z' }],
}

/** La même intervention, pas encore planifiée. */
export const toSchedule: InterventionDetail = {
  ...detail,
  status: 'TO_SCHEDULE',
  scheduledDate: null,
  slot: null,
  artisan: null,
  allowedTransitions: ['SCHEDULED', 'CANCELLED'],
  history: [],
}

export const page = <T>(content: T[], overrides: Partial<Page<T>> = {}): Page<T> => ({
  content,
  page: 0,
  size: 20,
  totalElements: content.length,
  totalPages: 1,
  ...overrides,
})

export const problem = (status: number, code: string, detail: string, instance: string, errors?: ProblemDetail['errors']): ProblemDetail => ({
  type: 'about:blank',
  title: status === 409 ? 'Conflict' : status === 404 ? 'Not Found' : 'Bad Request',
  status,
  detail,
  instance,
  code,
  ...(errors && { errors }),
})

export const hold: Hold = { holdId: '7c0e1f0a-4a1e-4f0b-9a57-0c1d2e3f4a5b', expiresAt: '2026-12-09T09:05:00Z', heldBy: 'Camille Dupont' }

/** E10 par rôle (contrat §2 `Me`, comptes de démonstration du realm). */
export const me = {
  ADMIN: { sub: '00000000-0000-4000-8000-000000000001', name: 'Administrateur', roles: ['ADMIN'], artisanId: null, customerId: null },
  STORE: { sub: '00000000-0000-4000-8000-000000000002', name: 'Camille Dupont', roles: ['STORE'], artisanId: null, customerId: null },
  ARTISAN: { sub: '00000000-0000-4000-8000-000000000003', name: 'Atelier Martin', roles: ['ARTISAN'], artisanId: 1, customerId: null },
  CUSTOMER: { sub: '00000000-0000-4000-8000-000000000005', name: 'Mme Durand', roles: ['CUSTOMER'], artisanId: null, customerId: 4 },
  NONE: { sub: '00000000-0000-4000-8000-000000000009', name: 'Sans rôle', roles: [], artisanId: null, customerId: null },
} satisfies Record<string, Me>

/** Contrat §2 `Customer` (spec 005). */
export const customer: Customer = { id: 4, name: 'Mme Durand', email: 'durand@example.org', phone: '0611223344', address: '12 rue des Lilas, 69003 Lyon' }

/** Client repris d'avant la spec 005 : coordonnées nulles. */
export const legacyCustomer: Customer = { id: 5, name: 'M. Faure', email: null, phone: null, address: null }
