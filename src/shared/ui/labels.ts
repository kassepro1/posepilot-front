// Table de traduction unique : tout libellé français d'une valeur du contrat vient d'ici.
// Un Record par enum : une valeur sans libellé ne compile pas.
import type { ArtisanAction, DayOfWeek, DocumentType, EngagementType, InterventionStatus, OnboardingStatus, QuoteAction, QuoteStatus, Requirement, Role, Slot, SlotState, Trade, VatRate } from '../api/types'

export const STATUS_LABELS: Record<InterventionStatus, string> = {
  TO_SCHEDULE: 'À planifier',
  SCHEDULED: 'Planifiée',
  IN_PROGRESS: 'En cours',
  DONE: 'Terminée',
  CANCELLED: 'Annulée',
}

/** Verbe de l'action qui mène à chaque statut (présentation seulement : la liste vient de l'API). */
export const ACTION_LABELS: Record<InterventionStatus, string> = {
  TO_SCHEDULE: 'Déplanifier',
  SCHEDULED: 'Planifier',
  IN_PROGRESS: 'Démarrer',
  DONE: 'Terminer',
  CANCELLED: 'Annuler l’intervention',
}

export const TRADE_LABELS: Record<Trade, string> = {
  KITCHEN: 'Cuisine',
  BATHROOM: 'Salle de bain',
  CARPENTRY: 'Menuiserie',
  FLOORING: 'Revêtement de sol',
}

/** En minuscules : il suit une date (« 15/12/2026 matin »). */
export const SLOT_LABELS: Record<Slot, string> = {
  MORNING: 'matin',
  AFTERNOON: 'après-midi',
}

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: 'Administrateur',
  STORE: 'Magasin',
  ARTISAN: 'Intervenant',
  CUSTOMER: 'Client',
}

// Spec 006 : intervenants et onboarding.

export const ENGAGEMENT_TYPE_LABELS: Record<EngagementType, string> = {
  EMPLOYEE: 'Employé',
  SELF_EMPLOYED: 'Auto-entrepreneur',
}

export const ONBOARDING_STATUS_LABELS: Record<OnboardingStatus, string> = {
  INVITED: 'Invité',
  DOCUMENTS_PENDING: 'Pièces attendues',
  UNDER_REVIEW: 'À contrôler',
  ACTIVE: 'Validé',
  REJECTED: 'Refusé',
}

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  DECENNIAL_INSURANCE: 'Assurance décennale',
  PROFESSIONAL_LIABILITY: 'Responsabilité civile professionnelle',
  KBIS: 'Extrait Kbis',
  INSEE_NOTICE: 'Avis de situation INSEE',
  EMPLOYMENT_CONTRACT: 'Contrat de travail',
}

/** Ce qui manque au dossier (`missingRequirements`, calculé par l'API). */
export const REQUIREMENT_LABELS: Record<Requirement, string> = {
  TRADES: 'Au moins un métier',
  SIRET: 'Le numéro SIRET',
  INSURANCE: 'Une assurance décennale ou RC professionnelle en cours de validité',
  COMPANY_REGISTRATION: 'Un extrait Kbis ou un avis de situation INSEE',
  EMPLOYMENT_CONTRACT: 'Le contrat de travail',
}

/** Libellé du bouton de chaque action de `allowedActions` (la liste vient de l'API). */
export const ARTISAN_ACTION_LABELS: Record<ArtisanAction, string> = {
  EDIT: 'Modifier',
  SUBMIT: 'Soumettre le dossier',
  APPROVE: 'Valider',
  REJECT: 'Refuser',
  INVITE: 'Générer un code d’invitation',
}

/** « Soumettre » vu de l'espace intervenant (même action, à la première personne). */
export const SUBMIT_OWN_LABEL = 'Soumettre mon dossier'

/**
 * Pièces proposées à la saisie selon le type d'engagement : présentation seulement (plan 006 §2).
 * Ce qui manque vient de `missingRequirements` ; l'API accepte ou refuse chaque pièce.
 */
export const DOCUMENT_TYPES_BY_ENGAGEMENT: Record<EngagementType, DocumentType[]> = {
  SELF_EMPLOYED: ['DECENNIAL_INSURANCE', 'PROFESSIONAL_LIABILITY', 'KBIS', 'INSEE_NOTICE'],
  EMPLOYEE: ['EMPLOYMENT_CONTRACT'],
}

// Spec 007 : devis.

export const QUOTE_STATUS_LABELS: Record<QuoteStatus, string> = {
  DRAFT: 'Brouillon',
  SENT: 'Envoyé',
  ACCEPTED: 'Accepté',
  REFUSED: 'Refusé',
  EXPIRED: 'Expiré',
}

/** Espace insécable avant « % » (typographie française). */
export const VAT_RATE_LABELS: Record<VatRate, string> = {
  VAT_5_5: '5,5\u00a0%',
  VAT_10: '10\u00a0%',
  VAT_20: '20\u00a0%',
}

/** Libellé du bouton de chaque action de `allowedActions` du devis (la liste vient de l'API). */
export const QUOTE_ACTION_LABELS: Record<QuoteAction, string> = {
  EDIT: 'Modifier',
  SEND: 'Envoyer au client',
  ACCEPT: 'Accepter le devis',
  REFUSE: 'Refuser le devis',
}

// Spec 008 : disponibilités.

/** Avec une majuscule : en-tête de la grille ; « Lundi matin » est le nom accessible d'une case. */
export const DAY_LABELS: Record<DayOfWeek, string> = {
  MONDAY: 'Lundi',
  TUESDAY: 'Mardi',
  WEDNESDAY: 'Mercredi',
  THURSDAY: 'Jeudi',
  FRIDAY: 'Vendredi',
  SATURDAY: 'Samedi',
  SUNDAY: 'Dimanche',
}

/** Indisponibilité sans demi-journée (`slot: null`). */
export const WHOLE_DAYS_LABEL = 'Journées entières'

// Spec 009 : notifications. Le texte d'une notification est son `message`, écrit par l'API : aucun libellé par type.

export const NOTIFICATIONS_LABEL = 'Notifications'

/** Marque d'une notification non lue (le statut ne passe jamais par la seule couleur). */
export const UNREAD_LABEL = 'Non lue'
export const READ_LABEL = 'Lue'

/** Nom accessible du lien de la barre : « Notifications, 3 non lues », « Notifications, 1 non lue », « Notifications » à 0. */
export const notificationsLinkLabel = (count: number) =>
  count > 0 ? `${NOTIFICATIONS_LABEL}, ${String(count)} ${count > 1 ? 'non lues' : 'non lue'}` : NOTIFICATIONS_LABEL

// Spec 010 : planning.

/** État d'une demi-journée (`state` de E40, décidé par l'API). Toujours écrit : la teinte ne fait que le doubler. */
export const SLOT_STATE_LABELS: Record<SlotState, string> = {
  FREE: 'Libre',
  HELD: 'Réservé',
  BUSY: 'Occupé',
  OFF: 'Absent',
}

/** Légende du planning. */
export const SLOT_STATE_DESCRIPTIONS: Record<SlotState, string> = {
  FREE: 'demi-journée disponible',
  HELD: 'créneau retenu pendant une planification',
  BUSY: 'rendez-vous planifié',
  OFF: 'hors des disponibilités',
}

// Spec 010 : tableau de bord. Nombres de devis par statut effectif (champs de `Dashboard.quotes`), au pluriel.

export const QUOTE_COUNT_LABELS = {
  sent: 'Envoyés',
  accepted: 'Acceptés',
  refused: 'Refusés',
  expired: 'Expirés',
} as const

export const ACCEPTANCE_RATE_LABEL = 'Taux d’acceptation'
export const READY_TO_SCHEDULE_LABEL = 'Prêtes à planifier'
export const SCHEDULED_THIS_WEEK_LABEL = 'Rendez-vous cette semaine'

/** « 3 / 10 demi-journées » : les deux nombres reçus, jamais un taux. */
export const workloadLabel = (occupied: number, available: number) => `${String(occupied)} / ${String(available)} demi-journées`
