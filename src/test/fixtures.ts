// Réponses simulées tirées des exemples du contrat (docs/contrat-api.md, version 3), sans champ inventé.
import type { Artisan, Customer, Me, Page, ProblemDetail } from '../shared/api/types'
import type { Hold, InterventionDetail, InterventionSummary } from '../features/interventions/types'
import type { ArtisanProfile, Invitation } from '../features/artisans/types'
import type { QuoteDetail, QuoteSummary } from '../features/quotes/types'
import type { Availability } from '../features/availability/types'
import type { Notification } from '../features/notifications/types'
import type { Dashboard } from '../features/dashboard/types'
import type { Planning, PlanningSlot } from '../features/planning/types'

export const artisan: Artisan = {
  id: 1, name: 'Atelier Martin', trades: ['KITCHEN'], phone: '0612345678', active: true,
  engagementType: 'SELF_EMPLOYED', siret: '81234567600017', onboardingStatus: 'ACTIVE',
}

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
  schedulable: false,
  quote: { id: 7, number: 'DEV-2026-0007', status: 'ACCEPTED' },
  history: [{ from: 'TO_SCHEDULE', to: 'SCHEDULED', at: '2026-12-02T14:05:00Z' }],
}

/** La même intervention, pas encore planifiée, devis accepté : l'API la dit planifiable (spec 007). */
export const toSchedule: InterventionDetail = {
  ...detail,
  status: 'TO_SCHEDULE',
  scheduledDate: null,
  slot: null,
  artisan: null,
  allowedTransitions: ['SCHEDULED', 'CANCELLED'],
  schedulable: true,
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
  /** `nouveau` : intervenant dont le compte n'est lié à aucune fiche (spec 006). */
  ARTISAN_UNLINKED: { sub: '00000000-0000-4000-8000-000000000007', name: 'Nina Nouveau', roles: ['ARTISAN'], artisanId: null, customerId: null },
  NONE: { sub: '00000000-0000-4000-8000-000000000009', name: 'Sans rôle', roles: [], artisanId: null, customerId: null },
} satisfies Record<string, Me>

/** Contrat §2 `Customer` (spec 005). */
export const customer: Customer = { id: 4, name: 'Mme Durand', email: 'durand@example.org', phone: '0611223344', address: '12 rue des Lilas, 69003 Lyon' }

/** Client repris d'avant la spec 005 : coordonnées nulles. */
export const legacyCustomer: Customer = { id: 5, name: 'M. Faure', email: null, phone: null, address: null }

/** Contrat §2 `ArtisanProfile` (spec 006). */
export const artisanProfile: ArtisanProfile = {
  ...artisan,
  version: 3,
  linked: true,
  documents: [
    { type: 'DECENNIAL_INSURANCE', reference: 'AXA-2026-778899', expiresOn: '2027-06-30' },
    { type: 'KBIS', reference: 'RCS Lyon 812 345 676', expiresOn: null },
  ],
  missingRequirements: [],
  rejectionReason: null,
  allowedActions: ['EDIT', 'SUBMIT'],
}

/** Contrat §2 `Invitation` (spec 006). */
export const invitation: Invitation = { invitationCode: 'Q7M2-K9XD-4TPA-W3HC-N8RZ-5LVB', expiresAt: '2026-12-16T09:00:00Z' }

/** Contrat §2 `QuoteSummary` (spec 007), recopié tel quel. */
export const quoteSummary: QuoteSummary = {
  id: 7, number: 'DEV-2026-0007', interventionId: 3, interventionReference: 'INT-2026-0003',
  customerName: 'Mme Durand', status: 'SENT', validUntil: '2027-01-08',
  totalExclTaxCents: 189477, totalVatCents: 19858, totalInclTaxCents: 209335,
  createdAt: '2026-12-09T10:00:00Z',
}

/** Contrat §2 `QuoteDetail` : l'exemple de référence du calcul (§7.2), recopié tel quel. */
export const quoteDetail: QuoteDetail = {
  ...quoteSummary,
  version: 2,
  lines: [
    { description: 'Pose de parquet (m²)', quantity: 12.5, unitPriceExclTaxCents: 4599, vatRate: 'VAT_10', lineExclTaxCents: 57488 },
    { description: 'Pose de cuisine', quantity: 1, unitPriceExclTaxCents: 120000, vatRate: 'VAT_10', lineExclTaxCents: 120000 },
    { description: 'Plinthes', quantity: 3, unitPriceExclTaxCents: 3333, vatRate: 'VAT_20', lineExclTaxCents: 9999 },
    { description: "Joint d'étanchéité", quantity: 1, unitPriceExclTaxCents: 1990, vatRate: 'VAT_5_5', lineExclTaxCents: 1990 },
  ],
  vatBreakdown: [
    { vatRate: 'VAT_5_5', baseExclTaxCents: 1990, vatCents: 109 },
    { vatRate: 'VAT_10', baseExclTaxCents: 177488, vatCents: 17749 },
    { vatRate: 'VAT_20', baseExclTaxCents: 9999, vatCents: 2000 },
  ],
  sentAt: '2026-12-09T10:05:00Z',
  decidedAt: null,
  allowedActions: ['ACCEPT', 'REFUSE'],
}

/** Le même devis encore en brouillon, vu du magasin (contrat §2 : `validUntil`, `sentAt` nuls). */
export const draftQuote: QuoteDetail = {
  ...quoteDetail,
  status: 'DRAFT',
  validUntil: null,
  sentAt: null,
  allowedActions: ['EDIT', 'SEND'],
}

/** Contrat §2 `Availability` (spec 008), recopié tel quel. */
export const availability: Availability = {
  version: 3,
  weekly: [{ dayOfWeek: 'MONDAY', slot: 'MORNING' }, { dayOfWeek: 'MONDAY', slot: 'AFTERNOON' }],
  unavailabilities: [{ id: 12, dateFrom: '2026-12-21', dateTo: '2027-01-01', slot: null, reason: 'Congés' }],
}

/** Contrat §4 : `409 UNAVAILABILITY_CONFLICT` et sa liste `conflicts` (exemple du contrat). */
export const unavailabilityConflict = (instance: string): ProblemDetail => ({
  ...problem(409, 'UNAVAILABILITY_CONFLICT', 'L’artisan a des rendez-vous sur cette période.', instance),
  conflicts: [{ interventionId: 5, reference: 'INT-2026-0005', scheduledDate: '2026-12-22', slot: 'MORNING' }],
})

/** Contrat §2 `Notification` (spec 009), recopié tel quel. */
export const notification: Notification = {
  id: 31, type: 'QUOTE_ACCEPTED', message: 'Le devis DEV-2026-0007 (INT-2026-0003) a été accepté.',
  interventionId: 3, quoteId: 7, artisanId: null, createdAt: '2026-12-09T10:12:00Z', read: false,
}

/** Contrat §2 `Dashboard` (spec 010), recopié tel quel. */
export const dashboard: Dashboard = {
  weekStart: '2026-12-07', weekEnd: '2026-12-13',
  interventionsByStatus: { TO_SCHEDULE: 4, SCHEDULED: 3, IN_PROGRESS: 2, DONE: 2, CANCELLED: 1 },
  readyToSchedule: 2,
  scheduledThisWeek: 3,
  quotes: { sent: 2, accepted: 6, refused: 1, expired: 1, acceptanceRate: 0.75 },
  artisanWorkload: [{ artisan: { id: 1, name: 'Atelier Martin' }, occupiedSlots: 3, availableSlots: 10 }],
}

const WEEK = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13']

/** 14 demi-journées `FREE` de la semaine d'exemple, triées comme l'API ; `cells` remplace certaines (« 2026-12-07 MORNING »). */
export const week = (cells: Record<string, Partial<PlanningSlot>> = {}): PlanningSlot[] =>
  WEEK.flatMap((date) => (['MORNING', 'AFTERNOON'] as const).map((slot) => ({
    date, slot, state: 'FREE' as const, intervention: null, heldBy: null, ...cells[`${date} ${slot}`],
  })))

const weekend = { '2026-12-12 MORNING': { state: 'OFF' }, '2026-12-12 AFTERNOON': { state: 'OFF' }, '2026-12-13 MORNING': { state: 'OFF' }, '2026-12-13 AFTERNOON': { state: 'OFF' } } as const

/** Contrat §2 `Planning` : l'exemple (Atelier Martin, lundi matin occupé) complété à 14 cellules, plus un second intervenant. */
export const planning: Planning = {
  weekStart: '2026-12-07',
  days: WEEK,
  artisans: [
    {
      artisan: { id: 1, name: 'Atelier Martin', trades: ['KITCHEN'] },
      slots: week({
        '2026-12-07 MORNING': { state: 'BUSY', intervention: { id: 5, reference: 'INT-2026-0005' } },
        '2026-12-08 MORNING': { state: 'HELD', heldBy: 'Camille Dupont' },
        ...weekend,
      }),
    },
    {
      artisan: { id: 2, name: 'Bains Bernard', trades: ['BATHROOM', 'FLOORING'] },
      slots: week({ '2026-12-09 MORNING': { state: 'OFF' }, '2026-12-09 AFTERNOON': { state: 'OFF' }, ...weekend }),
    },
  ],
}
