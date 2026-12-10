import { describe, expect, it } from 'vitest'
import { QUOTE_ACTIONS, QUOTE_STATUSES, VAT_RATES } from '../api/types'
import { QUOTE_ACTION_LABELS, QUOTE_STATUS_LABELS, VAT_RATE_LABELS } from './labels'

describe('Libellés des devis (spec 007)', () => {
  it('AC-64 — QuoteStatus, VatRate et QuoteAction ont chacun leur table complète', () => {
    expect(QUOTE_STATUSES.map((status) => QUOTE_STATUS_LABELS[status])).toEqual(['Brouillon', 'Envoyé', 'Accepté', 'Refusé', 'Expiré'])
    expect(VAT_RATES.map((rate) => VAT_RATE_LABELS[rate])).toEqual(['5,5\u00a0%', '10\u00a0%', '20\u00a0%'])
    expect(QUOTE_ACTIONS.map((action) => QUOTE_ACTION_LABELS[action])).toEqual(['Modifier', 'Envoyer au client', 'Accepter le devis', 'Refuser le devis'])
  })
})
