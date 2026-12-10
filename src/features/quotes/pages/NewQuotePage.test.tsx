import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { json, mockApi } from '../../../test/api'
import { draftQuote, problem, toSchedule } from '../../../test/fixtures'
import { renderAt } from '../../../test/render'
import type { QuoteDetail } from '../types'

const INTERVENTION = 'GET /api/v1/interventions/3'
const CREATE = 'POST /api/v1/interventions/3/quotes'

type User = ReturnType<typeof renderAt>['user']

/** Remplit la ligne `n` (1 pour la première) ; collage plutôt que frappe touche par touche (leçon L16). */
async function fillLine(user: User, n: number, { description = '', quantity = '', price = '', vat = '' }) {
  for (const [label, value] of [['Désignation', description], ['Quantité', quantity], ['Prix unitaire HT (€)', price]] as const) {
    if (!value) continue
    const field = screen.getByLabelText(`${label}, ligne ${String(n)}`)
    await user.clear(field)
    await user.click(field)
    await user.paste(value)
  }
  if (vat) await user.selectOptions(screen.getByLabelText(`TVA, ligne ${String(n)}`), vat)
}

const created: QuoteDetail = {
  ...draftQuote,
  lines: [
    { description: 'Pose de cuisine', quantity: 1, unitPriceExclTaxCents: 1990, vatRate: 'VAT_10', lineExclTaxCents: 1990 },
    { description: 'Plinthes', quantity: 12.5, unitPriceExclTaxCents: 30, vatRate: 'VAT_5_5', lineExclTaxCents: 375 },
  ],
  vatBreakdown: [{ vatRate: 'VAT_5_5', baseExclTaxCents: 375, vatCents: 21 }, { vatRate: 'VAT_10', baseExclTaxCents: 1990, vatCents: 199 }],
  // Incohérent exprès : un calcul local afficherait 25,85 € ; l'écran doit afficher 0,01 €.
  totalExclTaxCents: 2365, totalVatCents: 220, totalInclTaxCents: 1,
}

describe('Nouveau devis depuis une intervention', () => {
  it('AC-58 — une ligne vide au départ, la référence de l’intervention, aucun total calculé avant l’enregistrement', async () => {
    mockApi({ [INTERVENTION]: toSchedule })
    renderAt('/interventions/3/quotes/new')

    expect(await screen.findByRole('heading', { level: 1, name: 'Nouveau devis' })).toBeInTheDocument()
    expect(await screen.findByText('INT-2026-0003 · Mme Durand')).toBeInTheDocument()
    expect(screen.getByLabelText('Désignation, ligne 1')).toHaveValue('')
    expect(screen.getByLabelText('TVA, ligne 1')).toHaveValue('VAT_20')
    expect(within(screen.getByRole('combobox', { name: 'TVA, ligne 1' })).getAllByRole('option').map((o) => o.textContent)).toEqual(['5,5\u00a0%', '10\u00a0%', '20\u00a0%'])
    expect(screen.getByText('Les totaux sont calculés à l’enregistrement.')).toBeInTheDocument()
    expect(screen.queryByText(/€$/)).not.toBeInTheDocument()
  })

  it('AC-58 — ajouter puis retirer des lignes', async () => {
    mockApi({ [INTERVENTION]: toSchedule })
    const { user } = renderAt('/interventions/3/quotes/new')
    await screen.findByLabelText('Désignation, ligne 1')

    await user.click(screen.getByRole('button', { name: 'Ajouter une ligne' }))
    await user.click(screen.getByRole('button', { name: 'Ajouter une ligne' }))
    await fillLine(user, 2, { description: 'Deuxième' })
    await fillLine(user, 3, { description: 'Troisième' })
    expect(screen.getByLabelText('Désignation, ligne 3')).toHaveValue('Troisième')

    await user.click(screen.getByRole('button', { name: 'Retirer la ligne 2' }))
    expect(screen.queryByLabelText('Désignation, ligne 3')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Désignation, ligne 2')).toHaveValue('Troisième')
  })

  it('AC-58 — 50 lignes au plus : au-delà, le bouton d’ajout est désactivé et le dit', async () => {
    mockApi({ [INTERVENTION]: toSchedule })
    renderAt('/interventions/3/quotes/new')
    const add = await screen.findByRole('button', { name: 'Ajouter une ligne' })
    for (let n = 1; n < 50; n++) fireEvent.click(add)
    expect(screen.getByLabelText('Désignation, ligne 50')).toBeInTheDocument()
    expect(add).toBeDisabled()
    expect(screen.getByText('50 lignes au plus.')).toBeInTheDocument()
  })

  it('AC-58 — saisie invalide : un message sous chaque champ fautif, focus sur le premier, aucune requête', async () => {
    const api = mockApi({ [INTERVENTION]: toSchedule })
    const { user } = renderAt('/interventions/3/quotes/new')
    await screen.findByLabelText('Désignation, ligne 1')
    await user.click(screen.getByRole('button', { name: 'Ajouter une ligne' }))
    await fillLine(user, 1, { quantity: '1,255', price: '-3' })
    await fillLine(user, 2, { description: 'Plinthes', quantity: '0', price: '12' })

    await user.click(screen.getByRole('button', { name: 'Créer le brouillon' }))

    expect(screen.getByLabelText('Désignation, ligne 1')).toHaveAccessibleDescription('La désignation est obligatoire.')
    expect(screen.getByLabelText('Désignation, ligne 1')).toHaveFocus()
    expect(screen.getByLabelText('Quantité, ligne 1')).toHaveAccessibleDescription('La quantité a 2 décimales au plus.')
    expect(screen.getByLabelText('Prix unitaire HT (€), ligne 1')).toHaveAccessibleDescription('Le prix ne peut pas être négatif.')
    expect(screen.getByLabelText('Quantité, ligne 2')).toHaveAccessibleDescription('La quantité va de 0,01 à 9 999,99.')
    expect(screen.getByLabelText('Quantité, ligne 2')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Désignation, ligne 2')).toHaveAttribute('aria-invalid', 'false')
    expect(api.to(CREATE)).toHaveLength(0)
  })

  it('AC-58 — sans ligne : « Ajoutez au moins une ligne. », aucune requête', async () => {
    const api = mockApi({ [INTERVENTION]: toSchedule })
    const { user } = renderAt('/interventions/3/quotes/new')
    await user.click(await screen.findByRole('button', { name: 'Retirer la ligne 1' }))
    await user.click(screen.getByRole('button', { name: 'Créer le brouillon' }))
    expect(screen.getByText('Ajoutez au moins une ligne.')).toBeInTheDocument()
    expect(api.to(CREATE)).toHaveLength(0)
  })

  it('AC-58 — créer : POST avec description, quantity, unitPriceExclTaxCents (19,90 → 1990 ; 0,30 → 30) et vatRate, sans total ; puis le devis avec les totaux de la réponse', async () => {
    const api = mockApi({ [INTERVENTION]: toSchedule, [CREATE]: json(created, 201), 'GET /api/v1/quotes/7': created })
    const { user, router } = renderAt('/interventions/3/quotes/new')
    await screen.findByLabelText('Désignation, ligne 1')
    await fillLine(user, 1, { description: ' Pose de cuisine ', quantity: '1', price: '19,90', vat: 'VAT_10' })
    await user.click(screen.getByRole('button', { name: 'Ajouter une ligne' }))
    await fillLine(user, 2, { description: 'Plinthes', quantity: '12,5', price: '0,30', vat: 'VAT_5_5' })

    await user.click(screen.getByRole('button', { name: 'Créer le brouillon' }))

    await waitFor(() => { expect(api.to(CREATE)).toHaveLength(1) })
    expect(api.to(CREATE)[0]?.body).toStrictEqual({
      lines: [
        { description: 'Pose de cuisine', quantity: 1, unitPriceExclTaxCents: 1990, vatRate: 'VAT_10' },
        { description: 'Plinthes', quantity: 12.5, unitPriceExclTaxCents: 30, vatRate: 'VAT_5_5' },
      ],
    })
    await waitFor(() => { expect(router.state.location.pathname).toBe('/quotes/7') })
    expect(await screen.findByRole('heading', { level: 1, name: 'DEV-2026-0007' })).toBeInTheDocument()
    const totals = within(await screen.findByRole('region', { name: 'Totaux' }))
    expect(totals.getAllByRole('definition').at(-1)).toHaveTextContent('0,01 €')
    expect(totals.getAllByRole('definition')[0]).toHaveTextContent('23,65 €')
  })

  it('AC-58 — errors[] du serveur : lines[0].quantity sous la quantité de la ligne 1, saisie conservée', async () => {
    const refusal = problem(400, 'VALIDATION_ERROR', 'La requête est invalide.', '/api/v1/interventions/3/quotes', [
      { field: 'lines[0].quantity', message: 'La quantité va de 0,01 à 9 999,99.' },
      { field: 'lines[0].description', message: 'La désignation fait de 1 à 200 caractères.' },
    ])
    mockApi({ [INTERVENTION]: toSchedule, [CREATE]: json(refusal, 400) })
    const { user } = renderAt('/interventions/3/quotes/new')
    await screen.findByLabelText('Désignation, ligne 1')
    await fillLine(user, 1, { description: 'Pose', quantity: '2', price: '10' })
    await user.click(screen.getByRole('button', { name: 'Créer le brouillon' }))

    await waitFor(() => { expect(screen.getByLabelText('Quantité, ligne 1')).toHaveAccessibleDescription('La quantité va de 0,01 à 9 999,99.') })
    expect(screen.getByLabelText('Quantité, ligne 1')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Désignation, ligne 1')).toHaveAccessibleDescription('La désignation fait de 1 à 200 caractères.')
    expect(screen.getByLabelText('Quantité, ligne 1')).toHaveValue('2')
  })

  it.each([
    ['INTERVENTION_NOT_QUOTABLE', 'L’intervention INT-2026-0003 n’est plus à planifier : elle ne peut pas recevoir de devis.'],
    ['QUOTE_ALREADY_ACCEPTED', 'L’intervention INT-2026-0003 a déjà un devis accepté.'],
  ])('AC-63 — %s : le detail s’affiche, la saisie est conservée', async (code, detail) => {
    mockApi({ [INTERVENTION]: toSchedule, [CREATE]: json(problem(409, code, detail, '/api/v1/interventions/3/quotes'), 409) })
    const { user, router } = renderAt('/interventions/3/quotes/new')
    await screen.findByLabelText('Désignation, ligne 1')
    await fillLine(user, 1, { description: 'Pose de cuisine', quantity: '1', price: '1200' })
    await user.click(screen.getByRole('button', { name: 'Créer le brouillon' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(detail)
    expect(router.state.location.pathname).toBe('/interventions/3/quotes/new')
    expect(screen.getByLabelText('Désignation, ligne 1')).toHaveValue('Pose de cuisine')
    expect(screen.getByLabelText('Prix unitaire HT (€), ligne 1')).toHaveValue('1200')
  })

  it('AC-58 — double clic sur « Créer le brouillon » : une seule requête, bouton désactivé pendant l’envoi', async () => {
    let release: (response: Response) => void = () => undefined
    const api = mockApi({ [INTERVENTION]: toSchedule, [CREATE]: () => new Promise<Response>((resolve) => { release = resolve }) })
    const { user } = renderAt('/interventions/3/quotes/new', { clickThroughDisabled: true })
    await screen.findByLabelText('Désignation, ligne 1')
    await fillLine(user, 1, { description: 'Pose', quantity: '1', price: '10' })

    await user.dblClick(screen.getByRole('button', { name: 'Créer le brouillon' }))
    const pending = screen.getByRole('button', { name: 'Création…' })
    expect(pending).toBeDisabled()
    await user.click(pending)
    expect(api.to(CREATE)).toHaveLength(1)
    release(json(problem(409, 'INTERVENTION_NOT_QUOTABLE', 'Refusé.', '/api/v1/interventions/3/quotes'), 409))
    expect(await screen.findByRole('alert')).toHaveTextContent('Refusé.')
    expect(api.to(CREATE)).toHaveLength(1)
  })

  it('AC-58 — aucun calcul de montant dans le code des devis : ni opération sur un champ …Cents, ni reduce, ni arrondi', () => {
    const sources = import.meta.glob(['/src/features/quotes/**/*.{ts,tsx}', '/src/shared/ui/**/*.{ts,tsx}', '/src/features/interventions/**/*.{ts,tsx}', '!/src/**/*.test.{ts,tsx}'], { query: '?raw', import: 'default', eager: true })
    expect(Object.keys(sources).length).toBeGreaterThan(20)
    for (const [file, raw] of Object.entries(sources)) {
      const source = raw.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '') // commentaires retirés (leçon L6 : la garde vise le code)
      expect(source, file).not.toMatch(/Cents\w*\s*[-+*/%]|[-+*/%]\s*\w+\.?\w*Cents\b|\.reduce\(|Math\.(round|floor|ceil|trunc)|toFixed\(|parseFloat\(/)
    }
  })
})
