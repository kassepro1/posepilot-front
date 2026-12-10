import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { json, mockApi } from '../../../test/api'
import { dashboard, problem } from '../../../test/fixtures'
import { renderAt } from '../../../test/render'
import type { Dashboard } from '../types'

const E39 = 'GET /api/v1/dashboard'

/** Paires libellé → valeur d'une section (`<dl>` : `dt` puis `dd`). */
const pairs = (name: string) =>
  within(screen.getByRole('region', { name })).getAllByRole('term').map((term) => [term.textContent, term.nextElementSibling?.textContent])

/** Texte de la colonne « Demi-journées occupées » de la ligne d'un intervenant. */
const chargeText = (name: string) => within(screen.getByRole('rowheader', { name }).closest('tr') as HTMLElement).getAllByRole('cell')[0]?.textContent

describe('Tableau de bord (E39)', () => {
  it('AC-75 — les cinq statuts avec leur libellé et leur nombre, dans l’ordre du contrat', async () => {
    const api = mockApi({ [E39]: dashboard })
    renderAt('/dashboard')

    expect(await screen.findByRole('heading', { level: 1, name: 'Tableau de bord' })).toBeInTheDocument()
    await screen.findByRole('region', { name: 'Interventions' })
    expect(pairs('Interventions')).toEqual([['À planifier', '4'], ['Planifiée', '3'], ['En cours', '2'], ['Terminée', '2'], ['Annulée', '1']])
    expect(api.to(E39)).toHaveLength(1)
    expect(api.to(E39)[0]?.search.toString()).toBe('')
    expect(document.title).toBe('Tableau de bord · PosePilot')
  })

  it('AC-75 — un statut à zéro s’affiche « 0 », pas masqué', async () => {
    mockApi({ [E39]: { ...dashboard, interventionsByStatus: { ...dashboard.interventionsByStatus, CANCELLED: 0, IN_PROGRESS: 0 } } })
    renderAt('/dashboard')
    await screen.findByRole('region', { name: 'Interventions' })
    expect(pairs('Interventions')).toEqual([['À planifier', '4'], ['Planifiée', '3'], ['En cours', '0'], ['Terminée', '2'], ['Annulée', '0']])
  })

  it('AC-75 — « Prêtes à planifier » : 2 ; « Rendez-vous cette semaine » : 3, du 7 au 13 décembre 2026', async () => {
    mockApi({ [E39]: dashboard })
    renderAt('/dashboard')
    await screen.findByRole('region', { name: 'À planifier' })
    expect(pairs('À planifier')).toEqual([['Prêtes à planifier', '2'], ['Rendez-vous cette semaine', '3']])
    expect(within(screen.getByRole('region', { name: 'À planifier' })).getByText('Semaine du 7 au 13 décembre 2026')).toBeInTheDocument()
  })

  it('AC-75 — devis envoyés, acceptés, refusés, expirés et « Taux d’acceptation » : 75 %', async () => {
    mockApi({ [E39]: dashboard })
    renderAt('/dashboard')
    await screen.findByRole('region', { name: 'Devis' })
    expect(pairs('Devis')).toEqual([['Envoyés', '2'], ['Acceptés', '6'], ['Refusés', '1'], ['Expirés', '1'], ['Taux d’acceptation', '75\u00a0%']])
  })

  it('AC-75 — acceptanceRate null : « — », ni « 0 % » ni « NaN »', async () => {
    mockApi({ [E39]: { ...dashboard, quotes: { sent: 3, accepted: 0, refused: 0, expired: 0, acceptanceRate: null } } })
    renderAt('/dashboard')
    await screen.findByRole('region', { name: 'Devis' })
    expect(pairs('Devis').at(-1)).toEqual(['Taux d’acceptation', '—'])
    expect(screen.getByRole('region', { name: 'Devis' })).not.toHaveTextContent(/NaN|0 %/)
  })

  it('AC-75 — une réponse incohérente exprès s’affiche telle quelle : aucun total, aucun taux recalculé', async () => {
    // 6 acceptés sur 8 décidés ferait 75 % ; l'API dit 10 % : l'écran affiche 10 %. Aucune somme des statuts.
    const incoherent: Dashboard = {
      ...dashboard,
      interventionsByStatus: { TO_SCHEDULE: 1, SCHEDULED: 1, IN_PROGRESS: 1, DONE: 1, CANCELLED: 1 },
      readyToSchedule: 9,
      scheduledThisWeek: 7,
      quotes: { sent: 2, accepted: 6, refused: 1, expired: 1, acceptanceRate: 0.1 },
      artisanWorkload: [{ artisan: { id: 1, name: 'Atelier Martin' }, occupiedSlots: 12, availableSlots: 10 }],
    }
    mockApi({ [E39]: incoherent })
    renderAt('/dashboard')
    await screen.findByRole('region', { name: 'Devis' })
    expect(pairs('À planifier')).toEqual([['Prêtes à planifier', '9'], ['Rendez-vous cette semaine', '7']])
    expect(pairs('Devis').at(-1)).toEqual(['Taux d’acceptation', '10\u00a0%'])
    expect(screen.getByRole('main')).not.toHaveTextContent(/\b5\b|75|Total/)
    expect(chargeText('Atelier Martin')).toBe('12 / 10 demi-journées')
  })

  it('AC-75 — chargement, puis erreur de l’API : son detail affiché, aucun indicateur', async () => {
    mockApi({ [E39]: () => json(problem(403, 'FORBIDDEN', 'Accès refusé.', '/api/v1/dashboard'), 403) })
    renderAt('/dashboard')
    expect(screen.getByRole('status')).toHaveTextContent('Chargement du tableau de bord…')
    expect(await screen.findByText('Accès refusé.')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Interventions' })).not.toBeInTheDocument()
  })
})

describe('Tableau de bord — charge par intervenant', () => {
  const workload: Dashboard['artisanWorkload'] = [
    { artisan: { id: 3, name: 'Zinc et Fils' }, occupiedSlots: 1, availableSlots: 4 },
    { artisan: { id: 1, name: 'Atelier Martin' }, occupiedSlots: 3, availableSlots: 10 },
    { artisan: { id: 2, name: 'Bains Bernard' }, occupiedSlots: 0, availableSlots: 0 },
  ]

  it('AC-76 — une ligne par intervenant dans l’ordre reçu : nom, « 3 / 10 demi-journées », une barre au même nom accessible', async () => {
    mockApi({ [E39]: { ...dashboard, artisanWorkload: workload } })
    renderAt('/dashboard')
    const table = await screen.findByRole('table', { name: 'Charge des intervenants' })
    const rows = within(table).getAllByRole('row').slice(1)
    expect(rows.map((row) => within(row).getByRole('rowheader').textContent)).toEqual(['Zinc et Fils', 'Atelier Martin', 'Bains Bernard'])
    expect(chargeText('Atelier Martin')).toBe('3 / 10 demi-journées')
    const bar = within(rows[1] as HTMLElement).getByRole('progressbar', { name: 'Atelier Martin : 3 / 10 demi-journées' })
    expect(bar).toHaveAttribute('aria-valuetext', '3 / 10 demi-journées') // lu tel quel : pas de « 30 % » calculé
  })

  it('AC-76 — availableSlots 0 : « 0 / 0 demi-journées », sans barre ni division', async () => {
    mockApi({ [E39]: { ...dashboard, artisanWorkload: workload } })
    renderAt('/dashboard')
    const row = (await screen.findByRole('rowheader', { name: 'Bains Bernard' })).closest('tr') as HTMLElement
    expect(chargeText('Bains Bernard')).toBe('0 / 0 demi-journées')
    expect(within(row).queryByRole('progressbar')).not.toBeInTheDocument()
    expect(row).not.toHaveTextContent(/NaN|Infinity/)
  })

  it('AC-76 — aucun intervenant planifiable : « Aucun intervenant. »', async () => {
    mockApi({ [E39]: { ...dashboard, artisanWorkload: [] } })
    renderAt('/dashboard')
    expect(await screen.findByText('Aucun intervenant.')).toBeInTheDocument()
    expect(screen.queryByRole('table', { name: 'Charge des intervenants' })).not.toBeInTheDocument()
  })

  it('AC-75, AC-76 — aucun calcul d’indicateur dans le code du tableau de bord et du planning (test de source)', () => {
    const sources = import.meta.glob<string>(['/src/features/dashboard/**/*.{ts,tsx}', '/src/features/planning/**/*.{ts,tsx}', '!/src/**/*.test.{ts,tsx}'], { query: '?raw', import: 'default', eager: true })
    expect(Object.keys(sources).length).toBeGreaterThanOrEqual(8)
    // Les champs numériques de `Dashboard` ; une opération sur l'un d'eux serait un indicateur calculé ici.
    const FIELD = String.raw`(?:interventionsByStatus|readyToSchedule|scheduledThisWeek|sent|accepted|refused|expired|acceptanceRate|occupiedSlots|availableSlots)`
    const OPERATION = new RegExp(String.raw`\b${FIELD}\b(?:\[[^\]]*\])?\s*[-+*/%]|[-+*/%]\s*[\w.]*\b${FIELD}\b|\.reduce\(|Object\.values\(|Math\.|toFixed\(|parseFloat\(`)
    // Seule exception, de présentation (plan §2) : la longueur de la barre de charge, jamais affichée en texte.
    const BAR = '(workload.occupiedSlots / workload.availableSlots) * 100'
    let bars = 0
    for (const [file, raw] of Object.entries(sources)) {
      const code = raw.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '') // commentaires retirés (leçon L6)
      bars += code.split(BAR).length - 1
      expect(code.replaceAll(BAR, ''), file).not.toMatch(OPERATION)
    }
    expect(bars).toBe(1)
  })
})
