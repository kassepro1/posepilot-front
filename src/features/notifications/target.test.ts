import { describe, expect, it } from 'vitest'
import { notification } from '../../test/fixtures'
import { notificationTarget } from './target'

describe('Cible d’une notification (affichage : l’API décide de l’accès)', () => {
  it('AC-73 — le devis si quoteId, sinon l’intervention, sinon la fiche, sinon aucune (on reste sur la liste)', () => {
    expect(notificationTarget(notification)).toBe('/quotes/7')
    expect(notificationTarget({ ...notification, quoteId: null })).toBe('/interventions/3')
    expect(notificationTarget({ ...notification, quoteId: null, interventionId: null, artisanId: 2 })).toBe('/artisans/2')
    expect(notificationTarget({ ...notification, quoteId: null, interventionId: null, artisanId: null })).toBeNull()
  })

  it('AC-74 — la cible ne dépend jamais du type (type inconnu compris)', () => {
    expect(notificationTarget({ ...notification, type: 'SOMETHING_ADDED_LATER' })).toBe('/quotes/7')
    expect(notificationTarget({ ...notification, type: 'INTERVENTION_SCHEDULED', quoteId: null })).toBe('/interventions/3')
  })
})
