import { expect, test, type Browser, type Page } from '@playwright/test'
import { ACCOUNTS, CAPTURES, capture, login, navEntries, watchProblems } from './support'

// Spec 005, contre la vraie pile : clients, création d'intervention, espace client.
// Données : graine de démonstration de l'API ; chaque exécution crée un client neuf (e-mail unique).

/** Références des interventions de « Mme Durand » vues par le magasin (cliente liée au compte durand). */
async function referencesOf(browser: Browser, baseURL: string | undefined, customerName: string) {
  const context = await browser.newContext({ baseURL })
  const page = await context.newPage()
  await login(page, 'camille', '/customers')
  await page.getByLabel('Rechercher').fill(customerName)
  await page.getByRole('link', { name: customerName, exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: customerName })).toBeVisible()
  const references = await page.getByRole('table').getByRole('link').allInnerTexts()
  // Une intervention d'un autre client : la première de la liste générale qui n'est pas de cette cliente.
  await page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: 'Interventions' }).click()
  // Attendre la liste générale (colonne « Client ») : la table de la fiche, sans cette colonne, est encore là un instant.
  await expect(page.getByRole('columnheader', { name: 'Client' })).toBeVisible()
  const row = page.getByRole('row').filter({ hasNotText: customerName }).filter({ has: page.getByRole('link') }).first()
  const otherHref = (await row.getByRole('link').getAttribute('href')) ?? ''
  await context.close()
  return { references, otherHref }
}

async function rowsOf(page: Page) {
  return page.getByRole('table').getByRole('link').allInnerTexts()
}

test('E2E 9 — AC-43 à AC-45, AC-47 : camille crée un client puis une intervention pour lui ; aucune erreur ni violation CSP', async ({ page, baseURL }) => {
  const problems = await watchProblems(page, baseURL ?? '')
  // Captures : une cliente de démo lisible ; sinon un client neuf à chaque exécution (e-mail unique). `search` le retrouve.
  const stamp = Date.now().toString(36)
  const client = CAPTURES
    ? { name: 'Mme Bonnet', email: 'bonnet@example.org', phone: '0611000013', address: '15 rue Mercière, 69002 Lyon' }
    : { name: `Client E2E ${stamp}`, email: `e2e-${stamp}@example.org`, phone: '0699887766', address: '1 rue du Test, 69001 Lyon' }
  const search = CAPTURES ? 'Bonnet' : stamp

  await login(page, 'camille', '/interventions')
  expect(await navEntries(page)).toEqual(['Tableau de bord', 'Interventions', 'Planning', 'Devis', 'Clients', 'Artisans']) // spec 010

  // Clients : validation locale visible, puis création.
  await page.getByRole('link', { name: 'Clients' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Clients' })).toBeVisible()
  await expect(page.getByRole('table')).toBeVisible()
  await capture(page, '10-clients')
  await page.getByLabel('Nom').fill('A')
  await page.getByRole('button', { name: 'Ajouter le client' }).click()
  await expect(page.getByLabel('Nom')).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByText('Le nom fait de 2 à 120 caractères.')).toBeVisible()
  await capture(page, '11-client-validation')
  await page.getByLabel('Nom').fill(client.name)
  await page.getByLabel('E-mail').fill(client.email)
  await page.getByLabel('Téléphone').fill(client.phone)
  await page.getByLabel('Adresse').fill(client.address)
  const created = page.waitForResponse((r) => r.url().endsWith('/api/v1/customers') && r.request().method() === 'POST')
  await page.getByRole('button', { name: 'Ajouter le client' }).click()
  expect((await created).status()).toBe(201)
  await page.getByLabel('Rechercher').fill(search)
  await expect(page.getByRole('link', { name: client.name })).toBeVisible()

  // Le même e-mail une seconde fois : le refus de l'API sous le champ e-mail.
  await page.getByLabel('Nom').fill(`${client.name} bis`)
  await page.getByLabel('E-mail').fill(client.email.toUpperCase())
  await page.getByLabel('Téléphone').fill(client.phone)
  await page.getByLabel('Adresse').fill(client.address)
  const refused = page.waitForResponse((r) => r.url().endsWith('/api/v1/customers') && r.request().method() === 'POST')
  await page.getByRole('button', { name: 'Ajouter le client' }).click()
  const conflict = await refused
  expect(conflict.status()).toBe(409)
  const { detail } = (await conflict.json()) as { detail: string }
  await expect(page.getByLabel('E-mail')).toHaveAccessibleDescription(detail)

  // Nouvelle intervention pour ce client.
  await page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: 'Interventions' }).click()
  await page.getByRole('link', { name: 'Nouvelle intervention' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Nouvelle intervention' })).toBeVisible()
  await page.getByLabel('Rechercher un client').fill(search)
  await expect(page.getByRole('option', { name: `${client.name} · ${client.email}` })).toBeAttached()
  await page.getByLabel('Client', { exact: true }).selectOption({ label: `${client.name} · ${client.email}` })
  await expect(page.getByLabel('Adresse du chantier')).toHaveValue(client.address)
  await page.getByLabel('Métier').selectOption({ label: 'Salle de bain' })
  await capture(page, '12-nouvelle-intervention')
  const intervention = page.waitForResponse((r) => r.url().endsWith('/api/v1/interventions') && r.request().method() === 'POST')
  await page.getByRole('button', { name: 'Créer l’intervention' }).click()
  expect((await intervention).status()).toBe(201)

  await expect(page).toHaveURL(/\/interventions\/\d+$/)
  const reference = (await page.getByRole('heading', { level: 1 }).innerText()).trim()
  expect(reference).toMatch(/^INT-\d{4}-\d{4,}$/)
  await expect(page.getByText('À planifier', { exact: true })).toBeVisible()
  await capture(page, '13-intervention-creee')

  // Du détail à la fiche client, qui liste l'intervention.
  await page.getByRole('link', { name: client.name }).click()
  await expect(page.getByRole('heading', { level: 1, name: client.name })).toBeVisible()
  await expect(page.getByRole('table').getByRole('link', { name: reference })).toBeVisible()
  await capture(page, '14-fiche-client')
  await page.getByRole('button', { name: 'Modifier' }).click()
  await capture(page, '15-fiche-client-modification')
  await page.getByRole('button', { name: 'Annuler' }).click()

  // Seule trace admise : le navigateur note le 409 voulu plus haut ; aucune violation CSP (« CSP: … »), aucune exception.
  expect(problems.filter((problem) => !/Failed to load resource: .*status of 409/.test(problem))).toEqual([])
})

test('E2E 10 — AC-46, AC-37 : durand ne voit que ses interventions, en lecture seule ; l’URL d’une intervention d’un autre affiche le 404', async ({ browser, baseURL, page }) => {
  const { references, otherHref } = await referencesOf(browser, baseURL, 'Mme Durand')
  expect(references.length).toBeGreaterThan(0)
  expect(otherHref).toMatch(/^\/interventions\/\d+$/)
  const problems = await watchProblems(page, baseURL ?? '')

  const list = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/v1/interventions')
  await login(page, 'durand')
  await expect(page).toHaveURL(/\/my\/interventions$/)
  expect(new URL((await list).url()).searchParams.get('sort')).toBe('SCHEDULED_ASC')
  expect(await navEntries(page)).toEqual(['Mes interventions', 'Mes devis'])
  await expect(page.getByRole('heading', { level: 1, name: 'Mes interventions' })).toBeVisible()
  expect((await rowsOf(page)).sort()).toEqual([...references].sort())
  await expect(page.getByRole('link', { name: 'Nouvelle intervention' })).toHaveCount(0)
  await capture(page, '16-espace-client')

  // Détail en lecture seule : aucune action.
  await page.getByRole('link', { name: references[0] ?? '', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: references[0] ?? '' })).toBeVisible()
  await expect(page.getByRole('group', { name: 'Actions sur l’intervention' })).toHaveCount(0)
  await expect(page.getByRole('main').getByRole('button')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Mme Durand' })).toHaveCount(0) // pas de lien vers la fiche client
  await capture(page, '17-espace-client-detail')
  expect(problems).toEqual([])

  // URL saisie à la main : l'intervention d'un autre client → 404 de l'API, rien de ses données.
  const detail = page.waitForResponse((r) => r.url().endsWith(`/api/v1${otherHref}`))
  await page.goto(otherHref)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  const notFound = await detail
  expect(notFound.status()).toBe(404)
  const { detail: notFoundDetail, code } = (await notFound.json()) as { detail: string; code: string }
  expect(code).toBe('NOT_FOUND')
  await expect(page.getByRole('alert')).toHaveText(notFoundDetail)
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(0)
  await expect(page.getByTestId('user-name')).toHaveText(ACCOUNTS.durand.name)
})
