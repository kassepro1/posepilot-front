import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { json, mockApi, sequence } from '../../../test/api'
import { draftQuote, me, problem, quoteDetail } from '../../../test/fixtures'
import { renderAt } from '../../../test/render'
import type { QuoteDetail } from '../types'

const DETAIL = 'GET /api/v1/quotes/7'
const UPDATE = 'PUT /api/v1/quotes/7'
const SEND = 'POST /api/v1/quotes/7/send'
const ACCEPT = 'POST /api/v1/quotes/7/accept'
const REFUSE = 'POST /api/v1/quotes/7/refuse'
const EUR = (text: string) => text.replace(/ (?=\d{3}\b)/g, '\u202f').replace(/ €$/, '\u00a0€')
const held = () => {
  let release: (response: Response) => void = () => undefined
  const reply = () => new Promise<Response>((resolve) => { release = resolve })
  return { reply, release: (response: Response) => { release(response) } }
}
const conflict = (code: string, detail: string, instance: string) => json(problem(409, code, detail, instance), 409)

const accepted: QuoteDetail = { ...quoteDetail, version: 3, status: 'ACCEPTED', decidedAt: '2026-12-10T08:00:00Z', allowedActions: [] }
const sent: QuoteDetail = { ...quoteDetail, version: 3, allowedActions: ['ACCEPT', 'REFUSE'] }

const actions = () => within(screen.getByRole('group', { name: 'Actions sur le devis' })).getAllByRole('button')
const rowsOf = (name: string) => within(screen.getByRole('table', { name })).getAllByRole('row').slice(1).map((row) => within(row).getAllByRole('cell').map((cell) => cell.textContent))
const totals = () => within(screen.getByRole('region', { name: 'Totaux' }))

describe('Devis — lecture (client ou magasin)', () => {
  it('AC-60 — lignes, ventilation de TVA, trois totaux et « Valable jusqu’au » : tous tels que reçus de l’API', async () => {
    mockApi({ [DETAIL]: quoteDetail })
    renderAt('/quotes/7', { me: me.CUSTOMER })

    expect(await screen.findByRole('heading', { level: 1, name: 'DEV-2026-0007' })).toBeInTheDocument()
    expect(screen.getByText('Envoyé', { selector: '.MuiChip-label' })).toBeInTheDocument()
    expect(screen.getByText('08/01/2027')).toBeInTheDocument()
    expect(screen.getByText('Valable jusqu’au')).toBeInTheDocument()
    expect(rowsOf('Lignes du devis')).toEqual([
      ['Pose de parquet (m²)', '12,5', EUR('45,99 €'), '10\u00a0%', EUR('574,88 €')],
      ['Pose de cuisine', '1', EUR('1 200,00 €'), '10\u00a0%', EUR('1 200,00 €')],
      ['Plinthes', '3', EUR('33,33 €'), '20\u00a0%', EUR('99,99 €')],
      ["Joint d'étanchéité", '1', EUR('19,90 €'), '5,5\u00a0%', EUR('19,90 €')],
    ])
    expect(totals().getAllByRole('term').map((t) => t.textContent)).toEqual(['Total HT', 'TVA 5,5\u00a0% sur 19,90\u00a0€', 'TVA 10\u00a0% sur 1\u202f774,88\u00a0€', 'TVA 20\u00a0% sur 99,99\u00a0€', 'Total TVA', 'Total TTC'])
    expect(totals().getAllByRole('definition').map((d) => d.textContent)).toEqual([EUR('1 894,77 €'), EUR('1,09 €'), EUR('177,49 €'), EUR('20,00 €'), EUR('198,58 €'), EUR('2 093,35 €')])
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('AC-60 — allowedActions ACCEPT et REFUSE : deux boutons, dans l’ordre de l’API', async () => {
    mockApi({ [DETAIL]: quoteDetail })
    renderAt('/quotes/7', { me: me.CUSTOMER })
    await screen.findByRole('heading', { level: 1 })
    expect(actions().map((b) => b.textContent)).toEqual(['Accepter le devis', 'Refuser le devis'])
    expect(actions()[0]).toHaveClass('MuiButton-contained')
  })

  it('AC-60 — « Accepter » demande une confirmation dans la page avant d’envoyer accept avec la version', async () => {
    const api = mockApi({ [DETAIL]: quoteDetail, [ACCEPT]: accepted })
    const { user } = renderAt('/quotes/7', { me: me.CUSTOMER })

    await user.click(await screen.findByRole('button', { name: 'Accepter le devis' }))
    const confirmation = screen.getByRole('region', { name: 'Confirmer l’acceptation du devis DEV-2026-0007 de 2\u202f093,35\u00a0€' })
    expect(api.to(ACCEPT)).toHaveLength(0)

    await user.click(within(confirmation).getByRole('button', { name: 'Confirmer' }))

    await waitFor(() => { expect(api.to(ACCEPT).map((c) => c.body)).toEqual([{ version: 2 }]) })
    expect(await screen.findByText('Accepté', { selector: '.MuiChip-label' })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Actions sur le devis' })).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: /^Confirmer/ })).not.toBeInTheDocument()
  })

  it('AC-60 — « Refuser » : confirmation, puis refuse avec la version ; « Annuler » referme sans rien envoyer', async () => {
    const api = mockApi({ [DETAIL]: quoteDetail, [REFUSE]: { ...accepted, status: 'REFUSED' } })
    const { user } = renderAt('/quotes/7', { me: me.CUSTOMER })

    await user.click(await screen.findByRole('button', { name: 'Refuser le devis' }))
    await user.click(within(screen.getByRole('region', { name: 'Confirmer le refus du devis DEV-2026-0007 de 2\u202f093,35\u00a0€' })).getByRole('button', { name: 'Annuler' }))
    expect(screen.queryByRole('region', { name: /^Confirmer/ })).not.toBeInTheDocument()
    expect(api.to(REFUSE)).toHaveLength(0)

    await user.click(screen.getByRole('button', { name: 'Refuser le devis' }))
    await user.click(screen.getByRole('button', { name: 'Confirmer' }))
    await waitFor(() => { expect(api.to(REFUSE).map((c) => c.body)).toEqual([{ version: 2 }]) })
    expect(await screen.findByText('Refusé', { selector: '.MuiChip-label' })).toBeInTheDocument()
  })

  it.each([
    ['ACCEPTED', 'Accepté'],
    ['REFUSED', 'Refusé'],
    ['EXPIRED', 'Expiré'],
  ] as const)('AC-60 — allowedActions [] (%s) : aucun bouton, le statut « %s » est affiché', async (status, label) => {
    mockApi({ [DETAIL]: { ...quoteDetail, status, allowedActions: [] } })
    renderAt('/quotes/7', { me: me.CUSTOMER })
    expect(await screen.findByText(label, { selector: '.MuiChip-label' })).toBeInTheDocument()
    expect(screen.queryByRole('main') && within(screen.getByRole('main')).queryAllByRole('button')).toEqual([])
  })

  it('AC-60 — un ADMIN avec allowedActions [] n’a aucune action : seul l’API décide', async () => {
    mockApi({ [DETAIL]: { ...quoteDetail, allowedActions: [] } })
    renderAt('/quotes/7', { me: me.ADMIN })
    await screen.findByRole('heading', { level: 1 })
    expect(screen.queryByRole('group', { name: 'Actions sur le devis' })).not.toBeInTheDocument()
  })

  it.each([
    ['QUOTE_EXPIRED', 'Le devis DEV-2026-0007 a expiré le 08/01/2027.'],
    ['QUOTE_NOT_DECIDABLE', 'Le devis DEV-2026-0007 n’est plus en attente de réponse.'],
    ['QUOTE_ALREADY_ACCEPTED', 'L’intervention INT-2026-0003 a déjà un devis accepté.'],
  ])('AC-61 — %s : le detail s’affiche et le devis est relu', async (code, detail) => {
    const api = mockApi({ [DETAIL]: sequence(quoteDetail, { ...quoteDetail, status: 'EXPIRED', allowedActions: [] }), [ACCEPT]: conflict(code, detail, '/api/v1/quotes/7/accept') })
    const { user } = renderAt('/quotes/7', { me: me.CUSTOMER })

    await user.click(await screen.findByRole('button', { name: 'Accepter le devis' }))
    await user.click(screen.getByRole('button', { name: 'Confirmer' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(detail)
    await waitFor(() => { expect(api.to(DETAIL)).toHaveLength(2) })
    expect(await screen.findByText('Expiré', { selector: '.MuiChip-label' })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(detail)
  })

  it('AC-61 — STALE_VERSION : « modifié entre-temps » et « Recharger », sans réessai ; recharger relit le devis', async () => {
    const api = mockApi({ [DETAIL]: sequence(quoteDetail, sent), [REFUSE]: conflict('STALE_VERSION', 'Version 2 périmée.', '/api/v1/quotes/7/refuse') })
    const { user } = renderAt('/quotes/7', { me: me.CUSTOMER })

    await user.click(await screen.findByRole('button', { name: 'Refuser le devis' }))
    await user.click(screen.getByRole('button', { name: 'Confirmer' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Le devis a été modifié entre-temps.')
    expect(api.to(REFUSE)).toHaveLength(1)
    expect(api.to(DETAIL)).toHaveLength(1)
    await user.click(screen.getByRole('button', { name: 'Recharger' }))
    await waitFor(() => { expect(api.to(DETAIL)).toHaveLength(2) })
    await waitFor(() => { expect(screen.queryByRole('alert')).not.toBeInTheDocument() })

    await user.click(screen.getByRole('button', { name: 'Refuser le devis' }))
    await user.click(screen.getByRole('button', { name: 'Confirmer' }))
    await waitFor(() => { expect(api.to(REFUSE).at(-1)?.body).toEqual({ version: 3 }) })
  })

  it('AC-61 — double clic sur « Confirmer » : une seule requête ; bouton désactivé pendant l’envoi', async () => {
    const response = held()
    const api = mockApi({ [DETAIL]: quoteDetail, [ACCEPT]: response.reply })
    const { user } = renderAt('/quotes/7', { me: me.CUSTOMER, clickThroughDisabled: true })

    await user.click(await screen.findByRole('button', { name: 'Accepter le devis' }))
    await user.dblClick(screen.getByRole('button', { name: 'Confirmer' }))

    const pending = screen.getByRole('button', { name: 'Envoi…' })
    expect(pending).toBeDisabled()
    await user.click(pending)
    expect(api.to(ACCEPT)).toHaveLength(1)
    response.release(json(accepted))
    expect(await screen.findByText('Accepté', { selector: '.MuiChip-label' })).toBeInTheDocument()
    expect(api.to(ACCEPT)).toHaveLength(1)
  })

  it('AC-61 — un devis inconnu ou d’un autre : le 404 de l’API s’affiche', async () => {
    mockApi({ 'GET /api/v1/quotes/99': json(problem(404, 'NOT_FOUND', 'Devis 99 introuvable.', '/api/v1/quotes/99'), 404) })
    renderAt('/quotes/99', { me: me.CUSTOMER })
    expect(await screen.findByRole('alert')).toHaveTextContent('Devis 99 introuvable.')
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument()
  })

  it('AC-64 — une désignation contenant du HTML s’affiche comme du texte', async () => {
    const lines = [{ ...quoteDetail.lines[1], description: '<b onmouseover="alert(1)">Parquet</b>' }]
    mockApi({ [DETAIL]: { ...quoteDetail, lines } })
    renderAt('/quotes/7', { me: me.CUSTOMER })
    expect(await screen.findByText('<b onmouseover="alert(1)">Parquet</b>')).toBeInTheDocument()
    expect(document.querySelector('b[onmouseover]')).toBeNull()
  })
})

describe('Devis — brouillon et envoi (magasin)', () => {
  it('AC-59 — sans EDIT dans allowedActions, aucun champ n’est modifiable', async () => {
    mockApi({ [DETAIL]: { ...quoteDetail, allowedActions: ['ACCEPT', 'REFUSE'] } })
    renderAt('/quotes/7')
    await screen.findByRole('heading', { level: 1 })
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Enregistrer le brouillon' })).not.toBeInTheDocument()
  })

  it('AC-59 — « Envoyer au client » : send avec la version, puis lecture seule avec la date de validité', async () => {
    const sentQuote: QuoteDetail = { ...quoteDetail, version: 3, allowedActions: ['ACCEPT', 'REFUSE'] }
    const api = mockApi({ [DETAIL]: draftQuote, [SEND]: sentQuote })
    const { user } = renderAt('/quotes/7')

    expect(await screen.findByText('Brouillon', { selector: '.MuiChip-label' })).toBeInTheDocument()
    expect(screen.getAllByRole('textbox').length).toBeGreaterThan(0)
    expect(actions().map((b) => b.textContent)).toEqual(['Envoyer au client'])

    await user.click(screen.getByRole('button', { name: 'Envoyer au client' }))

    await waitFor(() => { expect(api.to(SEND).map((c) => c.body)).toEqual([{ version: 2 }]) })
    expect(await screen.findByText('Envoyé', { selector: '.MuiChip-label' })).toBeInTheDocument()
    expect(screen.getByText('08/01/2027')).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('AC-59 — QUOTE_NOT_EDITABLE à l’envoi : le detail s’affiche', async () => {
    mockApi({ [DETAIL]: draftQuote, [SEND]: conflict('QUOTE_NOT_EDITABLE', 'Le devis DEV-2026-0007 a déjà été envoyé.', '/api/v1/quotes/7/send') })
    const { user } = renderAt('/quotes/7')
    await user.click(await screen.findByRole('button', { name: 'Envoyer au client' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Le devis DEV-2026-0007 a déjà été envoyé.')
  })

  it('AC-59 — STALE_VERSION à l’envoi : « modifié entre-temps » et « Recharger »', async () => {
    const api = mockApi({ [DETAIL]: draftQuote, [SEND]: conflict('STALE_VERSION', 'Version 2 périmée.', '/api/v1/quotes/7/send') })
    const { user } = renderAt('/quotes/7')
    await user.click(await screen.findByRole('button', { name: 'Envoyer au client' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Le devis a été modifié entre-temps.')
    await user.click(screen.getByRole('button', { name: 'Recharger' }))
    await waitFor(() => { expect(api.to(DETAIL)).toHaveLength(2) })
    expect(api.to(SEND)).toHaveLength(1)
  })

  it('AC-59 — tant que des lignes modifiées ne sont pas enregistrées, l’envoi est suspendu (le client recevrait l’ancienne version)', async () => {
    const api = mockApi({ [DETAIL]: draftQuote })
    const { user } = renderAt('/quotes/7')
    const quantity = await screen.findByLabelText('Quantité, ligne 1')
    await user.clear(quantity)
    await user.type(quantity, '13')
    expect(screen.getByRole('button', { name: 'Envoyer au client' })).toBeDisabled()
    expect(screen.getByText('Enregistrez les modifications avant d’envoyer le devis.')).toBeInTheDocument()
    expect(api.to(SEND)).toHaveLength(0)
  })

  it('AC-58 — brouillon : lignes pré-remplies ; une ligne modifiée perd son total et les totaux sont marqués « avant modification »', async () => {
    mockApi({ [DETAIL]: draftQuote })
    const { user } = renderAt('/quotes/7')

    expect(await screen.findByLabelText('Désignation, ligne 1')).toHaveValue('Pose de parquet (m²)')
    expect(screen.getByLabelText('Quantité, ligne 1')).toHaveValue('12,5')
    expect(screen.getByLabelText('Prix unitaire HT (€), ligne 1')).toHaveValue('45,99')
    expect(screen.getByLabelText('TVA, ligne 1')).toHaveValue('VAT_10')
    expect(within(screen.getByRole('table', { name: 'Lignes du devis' })).getByText('574,88 €')).toBeInTheDocument()
    expect(totals().queryByText('Avant modification')).not.toBeInTheDocument()

    await user.type(screen.getByLabelText('Prix unitaire HT (€), ligne 1'), '9')

    expect(within(screen.getByRole('table', { name: 'Lignes du devis' })).queryByText('574,88 €')).not.toBeInTheDocument()
    expect(totals().getByText('Avant modification')).toBeInTheDocument()
    expect(totals().getByText('2 093,35 €')).toBeInTheDocument()
  })

  it('AC-58 — enregistrer : PUT avec les lignes en centimes et la version, sans aucun total ; les totaux affichés sont ceux de la réponse, même incohérents', async () => {
    // Réponse volontairement incohérente : un calcul local donnerait 2 093,35 € ; l'écran doit montrer 0,01 €.
    const saved: QuoteDetail = {
      ...draftQuote, version: 3,
      lines: draftQuote.lines.map((line, index) => (index === 0 ? { ...line, unitPriceExclTaxCents: 4600, lineExclTaxCents: 42 } : line)),
      totalExclTaxCents: 3, totalVatCents: 2, totalInclTaxCents: 1,
    }
    const api = mockApi({ [DETAIL]: draftQuote, [UPDATE]: saved })
    const { user } = renderAt('/quotes/7')

    const price = await screen.findByLabelText('Prix unitaire HT (€), ligne 1')
    await user.clear(price)
    await user.type(price, '46,00')
    await user.click(screen.getByRole('button', { name: 'Enregistrer le brouillon' }))

    await waitFor(() => { expect(api.to(UPDATE)).toHaveLength(1) })
    const body = api.to(UPDATE)[0]?.body as { lines: Record<string, unknown>[]; version: number }
    expect(body.version).toBe(2)
    expect(body.lines[0]).toStrictEqual({ description: 'Pose de parquet (m²)', quantity: 12.5, unitPriceExclTaxCents: 4600, vatRate: 'VAT_10' })
    expect(body.lines).toHaveLength(4)
    for (const line of body.lines) expect(Object.keys(line).sort()).toEqual(['description', 'quantity', 'unitPriceExclTaxCents', 'vatRate'])
    expect(Object.keys(body).sort()).toEqual(['lines', 'version'])

    await waitFor(() => { expect(totals().getAllByRole('definition').at(-1)).toHaveTextContent('0,01 €') })
    expect(totals().getAllByRole('definition')[0]).toHaveTextContent('0,03 €')
    expect(within(screen.getByRole('table', { name: 'Lignes du devis' })).getByText('0,42 €')).toBeInTheDocument()
    expect(totals().queryByText('Avant modification')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Envoyer au client' })).toBeEnabled()
  })

  it('AC-58 — errors[] du serveur (lines[0].quantity, lines) sous les champs visés, avec aria-invalid', async () => {
    const refusal = problem(400, 'VALIDATION_ERROR', 'La requête est invalide.', '/api/v1/quotes/7', [
      { field: 'lines[0].quantity', message: 'La quantité va de 0,01 à 9 999,99.' },
      { field: 'lines[1].unitPriceExclTaxCents', message: 'Le prix unitaire va de 0 à 10 000 000 centimes.' },
      { field: 'lines', message: 'Un devis a de 1 à 50 lignes.' },
    ])
    mockApi({ [DETAIL]: draftQuote, [UPDATE]: json(refusal, 400) })
    const { user } = renderAt('/quotes/7')

    await user.click(await screen.findByRole('button', { name: 'Enregistrer le brouillon' }))

    const quantity = screen.getByLabelText('Quantité, ligne 1')
    await waitFor(() => { expect(quantity).toHaveAttribute('aria-invalid', 'true') })
    expect(quantity).toHaveAccessibleDescription('La quantité va de 0,01 à 9 999,99.')
    expect(screen.getByLabelText('Prix unitaire HT (€), ligne 2')).toHaveAccessibleDescription('Le prix unitaire va de 0 à 10 000 000 centimes.')
    expect(screen.getByText('Un devis a de 1 à 50 lignes.')).toBeInTheDocument()
    expect(screen.getByLabelText('Quantité, ligne 2')).toHaveAttribute('aria-invalid', 'false')
  })

  it('AC-59 — STALE_VERSION à l’enregistrement : message, « Recharger », saisie conservée', async () => {
    mockApi({ [DETAIL]: draftQuote, [UPDATE]: conflict('STALE_VERSION', 'Version 2 périmée.', '/api/v1/quotes/7') })
    const { user } = renderAt('/quotes/7')
    const description = await screen.findByLabelText('Désignation, ligne 3')
    await user.clear(description)
    await user.type(description, 'Plinthes chêne')
    await user.click(screen.getByRole('button', { name: 'Enregistrer le brouillon' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Le devis a été modifié entre-temps.')
    expect(screen.getByLabelText('Désignation, ligne 3')).toHaveValue('Plinthes chêne')
  })

  it('AC-59 — STALE_VERSION à l’enregistrement puis « Recharger » : saisie remplacée par la version relue, « Envoyer au client » de nouveau possible', async () => {
    const fresh: QuoteDetail = { ...draftQuote, version: 3 }
    const api = mockApi({ [DETAIL]: sequence(draftQuote, fresh), [UPDATE]: conflict('STALE_VERSION', 'Version 2 périmée.', '/api/v1/quotes/7') })
    const { user } = renderAt('/quotes/7')
    const description = await screen.findByLabelText('Désignation, ligne 3')
    await user.clear(description)
    await user.type(description, 'Plinthes chêne')
    await user.click(screen.getByRole('button', { name: 'Enregistrer le brouillon' }))
    await user.click(await screen.findByRole('button', { name: 'Recharger' }))

    await waitFor(() => { expect(screen.getByLabelText('Désignation, ligne 3')).toHaveValue(draftQuote.lines[2]?.description) })
    expect(api.to(DETAIL)).toHaveLength(2)
    expect(screen.getByRole('button', { name: 'Envoyer au client' })).toBeEnabled()
    expect(screen.queryByText('Enregistrez les modifications avant d’envoyer le devis.')).not.toBeInTheDocument()
  })
})
