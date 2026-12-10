import { describe, expect, it } from 'vitest'
import { DAYS_OF_WEEK, QUOTE_ACTIONS, QUOTE_STATUSES, SLOT_STATES, VAT_RATES } from '../api/types'
import { DAY_LABELS, notificationsLinkLabel, SLOT_STATE_DESCRIPTIONS, SLOT_STATE_LABELS, QUOTE_ACTION_LABELS, QUOTE_STATUS_LABELS, VAT_RATE_LABELS, WHOLE_DAYS_LABEL } from './labels'

describe('Libellés des devis (spec 007)', () => {
  it('AC-64 — QuoteStatus, VatRate et QuoteAction ont chacun leur table complète', () => {
    expect(QUOTE_STATUSES.map((status) => QUOTE_STATUS_LABELS[status])).toEqual(['Brouillon', 'Envoyé', 'Accepté', 'Refusé', 'Expiré'])
    expect(VAT_RATES.map((rate) => VAT_RATE_LABELS[rate])).toEqual(['5,5\u00a0%', '10\u00a0%', '20\u00a0%'])
    expect(QUOTE_ACTIONS.map((action) => QUOTE_ACTION_LABELS[action])).toEqual(['Modifier', 'Envoyer au client', 'Accepter le devis', 'Refuser le devis'])
  })
})

describe('Libellés des disponibilités (spec 008)', () => {
  it('AC-70 — DayOfWeek a sa table de libellés complète, dans l’ordre du contrat ; « Journées entières » pour slot null', () => {
    expect(DAYS_OF_WEEK.map((day) => DAY_LABELS[day])).toEqual(['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'])
    expect(WHOLE_DAYS_LABEL).toBe('Journées entières')
  })
})

describe('Libellés des notifications (spec 009)', () => {
  it('AC-71 — nom accessible du lien : nombre de non lues, singulier et pluriel ; rien à 0', () => {
    expect(notificationsLinkLabel(3)).toBe('Notifications, 3 non lues')
    expect(notificationsLinkLabel(1)).toBe('Notifications, 1 non lue')
    expect(notificationsLinkLabel(0)).toBe('Notifications')
  })
})

describe('Libellés du planning (spec 010)', () => {
  it('AC-80 — SlotState a sa table de libellés complète, dans l’ordre du contrat, et sa légende', () => {
    expect(SLOT_STATES.map((state) => SLOT_STATE_LABELS[state])).toEqual(['Libre', 'Réservé', 'Occupé', 'Absent'])
    expect(SLOT_STATES.map((state) => SLOT_STATE_DESCRIPTIONS[state])).toEqual(['demi-journée disponible', 'créneau retenu pendant une planification', 'rendez-vous planifié', 'hors des disponibilités'])
  })
})
