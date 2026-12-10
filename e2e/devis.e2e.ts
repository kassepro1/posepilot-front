import { expect, test, type Browser, type Page, type Response } from '@playwright/test'
import { ACCOUNTS, capture, inDays, login, navEntries, watchProblems, weekdayFrom } from './support'

// Spec 007, contre la vraie pile : devis rédigé par le magasin, accepté par le client, puis planification.
// Données : chaque exécution crée sa propre intervention (pour « Mme Durand », cliente liée au compte durand),
// son devis et son rendez-vous. Rejouer = pile neuve, comme le reste de la suite (AGENTS.md §2).

async function newPage(browser: Browser, baseURL: string | undefined) {
  const context = await browser.newContext({ baseURL })
  return { context, page: await context.newPage() }
}

/** Montant d'une réponse de l'API, mis en forme par Intl ici même : indépendant du `formatCents` du front, sous test. */
const euros = (cents: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(`${String(cents).slice(0, -2) || '0'}.${String(cents).padStart(2, '0').slice(-2)}` as `${number}`)

const isQuoteWrite = (method: string, path: RegExp) => (r: Response) => r.request().method() === method && path.test(new URL(r.url()).pathname)

interface QuoteBody { id: number; number: string; status: string; totalExclTaxCents: number; totalVatCents: number; totalInclTaxCents: number; lines: { lineExclTaxCents: number }[]; validUntil: string | null }

async function totalsShown(page: Page) {
  return page.getByRole('region', { name: 'Totaux' }).getByRole('definition').allInnerTexts()
}

test('E2E 13 — AC-57 à AC-63 : camille rédige un devis de deux lignes et l’envoie ; durand l’accepte ; camille planifie ; sans devis accepté, le motif ; aucune violation CSP', async ({ browser, baseURL }) => {
  const store = await newPage(browser, baseURL)
  const storeProblems = await watchProblems(store.page, baseURL ?? '')
  const page = store.page

  // Une intervention neuve pour Mme Durand.
  await login(page, 'camille', '/interventions')
  expect(await navEntries(page)).toEqual(['Tableau de bord', 'Interventions', 'Planning', 'Devis', 'Clients', 'Artisans']) // spec 010
  await page.getByRole('link', { name: 'Nouvelle intervention' }).click()
  await page.getByLabel('Rechercher un client').fill('Durand')
  await expect(page.getByRole('option', { name: 'Mme Durand · durand@example.org' })).toBeAttached()
  await page.getByLabel('Client', { exact: true }).selectOption({ label: 'Mme Durand · durand@example.org' })
  await page.getByLabel('Métier').selectOption({ label: 'Cuisine' })
  await page.getByRole('button', { name: 'Créer l’intervention' }).click()
  await expect(page).toHaveURL(/\/interventions\/\d+$/)
  const interventionUrl = new URL(page.url()).pathname
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^INT-\d{4}-\d{4,}$/)
  const reference = (await page.getByRole('heading', { level: 1 }).innerText()).trim()

  // Sans devis accepté : pas de planification, et une mention neutre (AC-62 : le front ne devine pas le motif).
  const quoteBlock = page.getByRole('region', { name: 'Devis' })
  await expect(quoteBlock.getByText('Aucun devis')).toBeVisible()
  await expect(page.getByText('Planification indisponible pour le moment.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Planifier' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Annuler l’intervention' })).toBeVisible()
  await capture(page, '30-intervention-sans-devis')

  // Brouillon : validation locale sous le champ, aucune requête (AC-58).
  await page.getByRole('link', { name: 'Créer un devis' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Nouveau devis' })).toBeVisible()
  await expect(page.getByText(`${reference} · Mme Durand`)).toBeVisible()
  const posts: string[] = []
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().includes('/quotes')) posts.push(r.url()) })
  await page.getByLabel('Désignation, ligne 1').fill('Pose de cuisine')
  await page.getByLabel('Quantité, ligne 1').fill('1,255')
  await page.getByLabel('Prix unitaire HT (€), ligne 1').fill('-3')
  await page.getByRole('button', { name: 'Créer le brouillon' }).click()
  await expect(page.getByLabel('Quantité, ligne 1')).toHaveAccessibleDescription('La quantité a 2 décimales au plus.')
  await expect(page.getByLabel('Prix unitaire HT (€), ligne 1')).toHaveAccessibleDescription('Le prix ne peut pas être négatif.')
  expect(posts).toEqual([])
  await capture(page, '31-nouveau-devis-validation')

  // Deux lignes, prix à la française : 1 234,50 € et 8,90 € (envoyés 123450 et 890 centimes, sans total).
  await page.getByLabel('Quantité, ligne 1').fill('1')
  await page.getByLabel('Prix unitaire HT (€), ligne 1').fill('1 234,50')
  await page.getByLabel('TVA, ligne 1').selectOption({ label: '10\u00a0%' })
  await page.getByRole('button', { name: 'Ajouter une ligne' }).click()
  await page.getByLabel('Désignation, ligne 2').fill('Plinthes chêne (m)')
  await page.getByLabel('Quantité, ligne 2').fill('12,5')
  await page.getByLabel('Prix unitaire HT (€), ligne 2').fill('8,90')
  await page.getByLabel('TVA, ligne 2').selectOption({ label: '20\u00a0%' })
  const createdResponse = page.waitForResponse(isQuoteWrite('POST', /^\/api\/v1\/interventions\/\d+\/quotes$/))
  await page.getByRole('button', { name: 'Créer le brouillon' }).click()
  const createdReply = await createdResponse
  expect(createdReply.status()).toBe(201)
  expect(createdReply.request().postDataJSON()).toStrictEqual({
    lines: [
      { description: 'Pose de cuisine', quantity: 1, unitPriceExclTaxCents: 123450, vatRate: 'VAT_10' },
      { description: 'Plinthes chêne (m)', quantity: 12.5, unitPriceExclTaxCents: 890, vatRate: 'VAT_20' },
    ],
  })
  const created = (await createdReply.json()) as QuoteBody
  await expect(page).toHaveURL(new RegExp(`/quotes/${String(created.id)}$`))
  const quoteUrl = new URL(page.url()).pathname
  await expect(page.getByRole('heading', { level: 1, name: created.number })).toBeVisible()
  await expect(page.getByText('Brouillon', { exact: true })).toBeVisible()
  // Les montants affichés sont ceux de la réponse de l'API (AC-58).
  expect((await totalsShown(page)).at(-1)).toBe(euros(created.totalInclTaxCents))
  expect((await totalsShown(page))[0]).toBe(euros(created.totalExclTaxCents))
  await expect(page.getByRole('table', { name: 'Lignes du devis' }).getByText(euros(created.lines[1]?.lineExclTaxCents ?? -1))).toBeVisible()
  await capture(page, '32-devis-brouillon')

  // Envoi : lecture seule, date de validité (AC-59).
  const sentResponse = page.waitForResponse(isQuoteWrite('POST', /\/send$/))
  await page.getByRole('button', { name: 'Envoyer au client' }).click()
  const sent = (await (await sentResponse).json()) as QuoteBody
  expect(sent.status).toBe('SENT')
  await expect(page.getByText('Envoyé', { exact: true })).toBeVisible()
  await expect(page.getByText('Valable jusqu’au')).toBeVisible()
  await expect(page.getByText(sent.validUntil?.split('-').reverse().join('/') ?? '?')).toBeVisible()
  await expect(page.getByRole('main').getByRole('textbox')).toHaveCount(0)
  await capture(page, '33-devis-envoye')

  // durand, dans son espace : « Mes devis », le devis, l'acceptation confirmée dans la page (AC-60).
  const customer = await newPage(browser, baseURL)
  const customerProblems = await watchProblems(customer.page, baseURL ?? '')
  await login(customer.page, 'durand')
  expect(await navEntries(customer.page)).toEqual(['Mes interventions', 'Mes devis'])
  await customer.page.getByRole('link', { name: 'Mes devis' }).click()
  await expect(customer.page.getByRole('heading', { level: 1, name: 'Mes devis' })).toBeVisible()
  await expect(customer.page.getByRole('columnheader', { name: 'Client' })).toHaveCount(0)
  await capture(customer.page, '34-mes-devis')
  await customer.page.getByRole('link', { name: created.number, exact: true }).click()
  await expect(customer.page.getByRole('heading', { level: 1, name: created.number })).toBeVisible()
  expect((await totalsShown(customer.page)).at(-1)).toBe(euros(sent.totalInclTaxCents))
  await customer.page.getByRole('button', { name: 'Accepter le devis' }).click()
  await expect(customer.page.getByRole('region', { name: `Confirmer l’acceptation du devis ${created.number} de ${euros(sent.totalInclTaxCents)}` })).toBeVisible()
  await capture(customer.page, '35-confirmation-acceptation')
  const acceptResponse = customer.page.waitForResponse(isQuoteWrite('POST', /\/accept$/))
  await customer.page.getByRole('button', { name: 'Confirmer' }).click()
  expect((await acceptResponse).status()).toBe(200)
  await expect(customer.page.getByText('Accepté', { exact: true })).toBeVisible()
  await expect(customer.page.getByRole('group', { name: 'Actions sur le devis' })).toHaveCount(0)
  await capture(customer.page, '36-devis-accepte')
  expect(customerProblems).toEqual([])
  await customer.context.close()

  // camille : le bloc Devis dit « Accepté », la planification est proposée et aboutit (AC-62).
  await page.getByRole('link', { name: reference, exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`${interventionUrl}$`))
  await expect(quoteBlock.getByRole('link', { name: created.number })).toHaveAttribute('href', quoteUrl)
  await expect(quoteBlock.getByText('Accepté', { exact: true })).toBeVisible()
  await expect(page.getByText(/Planification indisponible/)).toHaveCount(0)
  await page.getByRole('button', { name: 'Planifier' }).click()
  await page.getByLabel('Date d’intervention').fill(inDays(weekdayFrom(21))) // jour ouvré (spec 008), après le congé de bernard de la graine (J+14 à J+20)
  await page.getByLabel('Créneau').selectOption('AFTERNOON')
  // Cuisines Bernard, jamais Atelier Martin : E2E 2 compte les rendez-vous de martin (leçon L22).
  await expect(page.getByRole('option', { name: 'Cuisines Bernard' })).toBeAttached()
  await page.getByLabel('Artisan disponible').selectOption({ label: 'Cuisines Bernard' })
  const scheduleResponse = page.waitForResponse(isQuoteWrite('POST', /\/schedule$/))
  await page.getByRole('button', { name: 'Confirmer la planification' }).click()
  expect((await scheduleResponse).status()).toBe(200)
  await expect(page.locator('main header').getByText('Planifiée', { exact: true })).toBeVisible()
  await capture(page, '37-intervention-planifiee')

  // La liste du magasin : le devis, accepté, avec le total TTC de l'API (AC-57).
  await page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: 'Devis' }).click()
  await page.getByLabel('Statut').selectOption({ label: 'Accepté' })
  await expect(page).toHaveURL(/\?status=ACCEPTED$/)
  const row = page.getByRole('row').filter({ has: page.getByRole('link', { name: created.number, exact: true }) })
  await expect(row).toContainText(euros(sent.totalInclTaxCents))
  await capture(page, '38-liste-devis')

  expect(storeProblems).toEqual([]) // ni violation CSP, ni erreur console, ni exception
  await store.context.close()
})

test('E2E 14 — AC-60, AC-61, AC-37 : durand ne voit que ses devis ; l’URL du devis d’un autre client affiche le 404 de l’API', async ({ browser, baseURL, page }) => {
  // Le devis d'un autre client, relevé par le magasin.
  const store = await newPage(browser, baseURL)
  await login(store.page, 'camille', '/quotes')
  await store.page.getByLabel('Statut').selectOption({ label: 'Accepté' })
  await expect(store.page).toHaveURL(/status=ACCEPTED/)
  await expect(store.page.getByRole('columnheader', { name: 'Client' })).toBeVisible()
  const other = store.page.getByRole('row').filter({ hasNotText: 'Mme Durand' }).filter({ has: store.page.getByRole('link') }).first()
  const otherHref = (await other.getByRole('link').getAttribute('href')) ?? ''
  expect(otherHref).toMatch(/^\/quotes\/\d+$/)
  await store.context.close()

  const problems = await watchProblems(page, baseURL ?? '')
  const list = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/v1/quotes')
  await login(page, 'durand', '/my/quotes')
  const quotes = (await (await list).json()) as { content: { customerName: string; status: string }[] }
  expect(quotes.content.length).toBeGreaterThan(0)
  for (const quote of quotes.content) {
    expect(quote.customerName).toBe('Mme Durand')
    expect(quote.status).not.toBe('DRAFT')
  }
  await expect(page.getByRole('heading', { level: 1, name: 'Mes devis' })).toBeVisible()
  expect(problems).toEqual([])

  // URL saisie à la main : le devis d'un autre → 404 de l'API, rien de ses données.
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
