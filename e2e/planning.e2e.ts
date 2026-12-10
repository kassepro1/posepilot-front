import { expect, test, type Locator, type Page, type Response } from '@playwright/test'
import { capture, login, navEntries, watchProblems } from './support'

// Spec 010, contre la vraie pile : tableau de bord (E39) et planning (E40). L'écran est comparé à la réponse
// réellement reçue : aucun chiffre n'est écrit en dur ici, la graine relative (CURRENT_DATE) change chaque jour.

interface Dashboard {
  weekStart: string
  weekEnd: string
  interventionsByStatus: Record<string, number>
  readyToSchedule: number
  scheduledThisWeek: number
  quotes: { sent: number; accepted: number; refused: number; expired: number; acceptanceRate: number | null }
  artisanWorkload: { artisan: { name: string }; occupiedSlots: number; availableSlots: number }[]
}
interface Planning {
  weekStart: string
  artisans: { artisan: { name: string }; slots: { state: string }[] }[]
}

const isApi = (path: string) => (response: Response) => new URL(response.url()).pathname === path && response.request().method() === 'GET'
const values = (region: Locator) => region.locator('dd').allInnerTexts()
const rowNames = (page: Page) => page.getByRole('table', { name: /^Planning/ }).locator('tbody th[scope="row"] > :first-child').allInnerTexts()
/** INT-2026-0005 (martin, J+2 au matin, graine) tombe dans la semaine suivante quand J+2 dépasse dimanche. */
const appointmentNextWeek = () => ((new Date().getDay() + 6) % 7) + 2 > 6
const STATE_LABELS: Record<string, string> = { FREE: 'Libre', HELD: 'Réservé', BUSY: 'Occupé', OFF: 'Absent' }

test('E2E 20 — AC-75 à AC-80 : camille arrive sur le tableau de bord (chiffres = E39), ouvre le planning (lignes et états = E40), suit une cellule, filtre ; mobile sans débordement ; aucune violation CSP', async ({ page, baseURL }) => {
  const problems = await watchProblems(page, baseURL ?? '')
  const e39 = page.waitForResponse(isApi('/api/v1/dashboard'))
  await login(page, 'camille')

  // AC-80 : accueil du magasin = première entrée de la navigation.
  await expect(page).toHaveURL(/\/dashboard$/)
  expect(await navEntries(page)).toEqual(['Tableau de bord', 'Interventions', 'Planning', 'Devis', 'Clients', 'Artisans'])
  const dashboard = (await (await e39).json()) as Dashboard
  await expect(page.getByRole('heading', { level: 1, name: 'Tableau de bord' })).toBeVisible()

  // AC-75 : chaque nombre affiché est celui de la réponse, dans l'ordre du contrat.
  const byStatus = dashboard.interventionsByStatus
  expect(await values(page.getByRole('region', { name: 'Interventions' }))).toEqual(
    ['TO_SCHEDULE', 'SCHEDULED', 'IN_PROGRESS', 'DONE', 'CANCELLED'].map((status) => String(byStatus[status])))
  expect(await values(page.getByRole('region', { name: 'À planifier' }))).toEqual([String(dashboard.readyToSchedule), String(dashboard.scheduledThisWeek)])
  const { quotes } = dashboard
  const rate = quotes.acceptanceRate === null ? '—' : `${String(Math.round(quotes.acceptanceRate * 100))}\u00a0%` // référence du test, pas de l'écran
  expect(await values(page.getByRole('region', { name: 'Devis' }))).toEqual([String(quotes.sent), String(quotes.accepted), String(quotes.refused), String(quotes.expired), rate])
  // AC-76 : une ligne par intervenant planifiable, dans l'ordre reçu, avec les deux nombres reçus.
  const workload = page.getByRole('table', { name: 'Charge des intervenants' })
  expect(dashboard.artisanWorkload.length).toBeGreaterThan(0)
  await expect(workload.locator('tbody tr')).toHaveText(dashboard.artisanWorkload.map((w) => `${w.artisan.name}${String(w.occupiedSlots)} / ${String(w.availableSlots)} demi-journées`))
  for (const w of dashboard.artisanWorkload.filter((item) => item.availableSlots > 0)) {
    await expect(workload.getByRole('progressbar', { name: `${w.artisan.name} : ${String(w.occupiedSlots)} / ${String(w.availableSlots)} demi-journées` })).toBeVisible()
  }
  await capture(page, '50-tableau-de-bord')

  // AC-77 : le planning de la semaine, lignes et états tels que reçus.
  const e40 = page.waitForResponse(isApi('/api/v1/planning'))
  await page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: 'Planning' }).click()
  const planning = (await (await e40).json()) as Planning
  const table = page.getByRole('table', { name: /^Planning, semaine du / })
  await expect(table).toBeVisible()
  expect(await rowNames(page)).toEqual(planning.artisans.map((row) => row.artisan.name))
  for (const [index, row] of planning.artisans.entries()) {
    const cells = table.locator('tbody tr').nth(index).locator('td')
    await expect(cells).toHaveCount(14)
    for (const [slot, { state }] of row.slots.entries()) await expect(cells.nth(slot)).toContainText(STATE_LABELS[state] ?? '?')
  }
  await expect(page.getByRole('list', { name: 'Légende' }).getByRole('listitem')).toHaveCount(4)
  await capture(page, '51-planning-semaine')

  // AC-78 : une cellule occupée mène à son intervention. AC-77 : la navigation de semaine relance E40 avec weekStart.
  if (appointmentNextWeek()) {
    const next = page.waitForResponse((r) => isApi('/api/v1/planning')(r) && new URL(r.url()).searchParams.has('weekStart'))
    await page.getByRole('button', { name: 'Semaine suivante' }).click()
    await next
  }
  const busy = page.getByRole('cell', { name: /^Atelier Martin, .+, matin : occupé, INT-2026-0005$/ })
  await expect(busy).toBeVisible()
  await busy.getByRole('link', { name: 'INT-2026-0005' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'INT-2026-0005' })).toBeVisible()
  await page.goBack()
  await expect(table).toBeVisible()

  // Filtre « Métier » : trade part dans la requête, les lignes sont celles de la réponse.
  const filtered = page.waitForResponse((r) => isApi('/api/v1/planning')(r) && new URL(r.url()).searchParams.get('trade') === 'BATHROOM')
  await page.getByLabel('Métier').selectOption('BATHROOM')
  const bathroom = (await (await filtered).json()) as Planning
  await expect(table.locator('tbody tr')).toHaveCount(bathroom.artisans.length)
  expect(await rowNames(page)).toEqual(bathroom.artisans.map((row) => row.artisan.name))
  expect(bathroom.artisans.map((row) => row.artisan.name)).not.toContain('Atelier Martin')
  await page.getByLabel('Métier').selectOption('')
  await expect(table.locator('tbody tr')).toHaveCount(planning.artisans.length)

  // AC-79 : sous 600 px, la table défile dans son conteneur ; la page, elle, ne déborde pas.
  for (const [width, name] of [[768, '52-planning-768'], [375, '53-planning-375']] as const) {
    await page.setViewportSize({ width, height: 900 })
    await expect(table).toBeVisible()
    const overflow = await table.evaluate((element) => ({
      page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      container: (element.parentElement?.scrollWidth ?? 0) - (element.parentElement?.clientWidth ?? 0),
    }))
    expect(overflow.page, `page à ${String(width)} px`).toBeLessThanOrEqual(0)
    expect(overflow.container, `table à ${String(width)} px`).toBeGreaterThan(0)
    await capture(page, name)
  }
  await page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: 'Tableau de bord' }).click()
  await expect(page.getByRole('table', { name: 'Charge des intervenants' })).toBeVisible()
  await capture(page, '54-tableau-de-bord-375')

  expect(problems).toEqual([])
})

test('E2E 21 — AC-80, AC-37 : martin n’a que « Mon planning » et sa seule ligne, même avec un trade forcé ; ni E39 ni 403 ; le tableau de bord saisi à la main affiche le 403 de l’API', async ({ page, baseURL }) => {
  const problems = await watchProblems(page, baseURL ?? '')
  const dashboardCalls: string[] = []
  const refused: string[] = []
  page.on('response', (r) => {
    if (new URL(r.url()).pathname === '/api/v1/dashboard') dashboardCalls.push(r.url())
    if (r.status() === 403) refused.push(r.url())
  })

  await login(page, 'martin')
  await expect(page).toHaveURL(/\/my\/appointments$/) // AC-80 : accueil de l'intervenant
  expect(await navEntries(page)).toEqual(['Mes rendez-vous', 'Mon planning', 'Mes disponibilités', 'Mon profil'])

  const e40 = page.waitForResponse(isApi('/api/v1/planning'))
  await page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: 'Mon planning' }).click()
  const own = (await (await e40).json()) as Planning
  await expect(page.getByRole('heading', { level: 1, name: 'Mon planning' })).toBeVisible()
  expect(own.artisans.map((row) => row.artisan.name)).toEqual(['Atelier Martin'])
  expect(await rowNames(page)).toEqual(['Atelier Martin'])
  await expect(page.getByLabel('Métier')).toHaveCount(0)
  if (appointmentNextWeek()) await page.getByRole('button', { name: 'Semaine suivante' }).click()
  await expect(page.getByRole('cell', { name: /^Atelier Martin, .+, matin : occupé, INT-2026-0005$/ }).getByRole('link', { name: 'INT-2026-0005' })).toBeVisible()
  await capture(page, '55-mon-planning')
  expect(dashboardCalls).toEqual([])
  expect(refused).toEqual([])
  expect(problems).toEqual([])

  // URL saisie à la main (rechargement → /login → SSO) : le planning du magasin avec un métier qui n'est pas le sien.
  // L'API ignore `trade` pour un intervenant et ne renvoie que sa ligne.
  const forced = page.waitForResponse((r) => isApi('/api/v1/planning')(r) && new URL(r.url()).searchParams.get('trade') === 'BATHROOM')
  await page.goto('/planning?trade=BATHROOM')
  await page.getByRole('button', { name: 'Se connecter' }).click()
  const scoped = (await (await forced).json()) as Planning
  expect(scoped.artisans.map((row) => row.artisan.name)).toEqual(['Atelier Martin'])
  await expect(page.getByRole('table', { name: /^Planning/ }).locator('tbody tr')).toHaveCount(1)
  expect(refused).toEqual([])

  // Le tableau de bord n'est pas dans son menu ; saisi à la main, il affiche le refus de l'API (masquer n'est pas protéger).
  const e39 = page.waitForResponse(isApi('/api/v1/dashboard'))
  await page.goto('/dashboard')
  await page.getByRole('button', { name: 'Se connecter' }).click()
  const forbidden = await e39
  expect(forbidden.status()).toBe(403)
  const { detail } = (await forbidden.json()) as { detail: string }
  await expect(page.getByRole('alert')).toHaveText(detail)
  await expect(page.getByRole('region', { name: 'Interventions' })).toHaveCount(0)
})
