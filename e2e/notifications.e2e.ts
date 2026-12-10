import { expect, test, type Browser, type Page, type Response } from '@playwright/test'
import { ACCOUNTS, capture, login, watchProblems } from './support'

// Spec 009, contre la vraie pile : un changement métier écrit un événement dans l'outbox, publié dans Kafka,
// consommé par l'API qui en tire des notifications ; le front n'en voit que E36 à E38 et interroge E37 toutes
// les 30 s. Les attentes sont donc bornées (relais de l'outbox + Kafka + une période d'interrogation).
// Données : chaque test crée son intervention (cliente « Mme Durand », compte durand) et son devis.

/** Délai borné d'arrivée d'une notification : relais (1 s) + Kafka + une interrogation de E37 (30 s), avec marge. */
const DELIVERY = 50_000

async function newPage(browser: Browser, baseURL: string | undefined) {
  const context = await browser.newContext({ baseURL })
  return { context, page: await context.newPage() }
}

const isApi = (method: string, path: RegExp) => (r: Response) => r.request().method() === method && path.test(new URL(r.url()).pathname)
const unreadLink = (page: Page) => page.getByRole('link', { name: /^Notifications/ })

interface NotificationBody { id: number; type: string; message: string; read: boolean; quoteId: number | null }

/** Magasin : une intervention neuve pour Mme Durand et un brouillon de devis d'une ligne ; rend sa référence et le numéro du devis. */
async function interventionWithDraft(page: Page) {
  await page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: 'Interventions' }).click()
  await page.getByRole('link', { name: 'Nouvelle intervention' }).click()
  await page.getByLabel('Rechercher un client').fill('Durand')
  await expect(page.getByRole('option', { name: 'Mme Durand · durand@example.org' })).toBeAttached()
  await page.getByLabel('Client', { exact: true }).selectOption({ label: 'Mme Durand · durand@example.org' })
  await page.getByLabel('Métier').selectOption({ label: 'Cuisine' })
  await page.getByRole('button', { name: 'Créer l’intervention' }).click()
  await expect(page).toHaveURL(/\/interventions\/\d+$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^INT-\d{4}-\d{4,}$/)
  const reference = (await page.getByRole('heading', { level: 1 }).innerText()).trim()
  await page.getByRole('link', { name: 'Créer un devis' }).click()
  await page.getByLabel('Désignation, ligne 1').fill('Pose de cuisine')
  await page.getByLabel('Quantité, ligne 1').fill('1')
  await page.getByLabel('Prix unitaire HT (€), ligne 1').fill('900')
  await page.getByRole('button', { name: 'Créer le brouillon' }).click()
  await expect(page).toHaveURL(/\/quotes\/\d+$/)
  const number = (await page.getByRole('heading', { level: 1 }).innerText()).trim()
  expect(number).toMatch(/^DEV-\d{4}-\d{4,}$/)
  return { reference, number, quotePath: new URL(page.url()).pathname }
}

/** Ouvre « Notifications » par la barre, puis par « Mes interventions » et retour : chaque arrivée relit E36. */
async function openNotifications(page: Page, firstEntry: string) {
  await page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: firstEntry }).click()
  await unreadLink(page).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Notifications' })).toBeVisible()
}

/** Marque comme lues, par l'écran, toutes les non lues du compte (filtre « Non lues seulement », une par une). */
async function readAll(page: Page) {
  // Case pilotée par l'URL (mise à jour un tour plus tard par le routeur) : clic, puis état attendu (check() lit trop tôt).
  await page.getByRole('checkbox', { name: 'Non lues seulement' }).click()
  await expect(page).toHaveURL(/\?unreadOnly=true$/)
  await expect(page.getByRole('checkbox', { name: 'Non lues seulement' })).toBeChecked()
  for (let round = 0; round < 60; round++) {
    const row = page.getByRole('main').getByRole('table').getByRole('link').first()
    await expect(row.or(page.getByText('Aucune notification non lue.'))).toBeVisible()
    if (await page.getByText('Aucune notification non lue.').isVisible()) return
    const read = page.waitForResponse(isApi('POST', /^\/api\/v1\/notifications\/\d+\/read$/))
    await row.click()
    expect((await read).status()).toBe(204)
    const list = page.waitForResponse(isApi('GET', /^\/api\/v1\/notifications$/))
    await page.goBack()
    await list
  }
  throw new Error('plus de 60 notifications non lues : la boucle de lecture ne converge pas')
}

test('E2E 18 — AC-71 à AC-74 : camille envoie un devis ; durand voit la pastille passer à 1 (Kafka, interrogation), la notification, l’ouvre : lue, pastille à 0 ; aucune violation CSP', async ({ browser, baseURL }) => {
  test.setTimeout(240_000)
  const store = await newPage(browser, baseURL)
  const storeProblems = await watchProblems(store.page, baseURL ?? '')
  await login(store.page, 'camille', '/interventions')
  await expect(unreadLink(store.page)).toBeVisible()
  const { reference, number, quotePath } = await interventionWithDraft(store.page)

  // durand : l'événement INTERVENTION_CREATED de cette intervention est arrivé, puis tout est lu (pastille à 0).
  const customer = await newPage(browser, baseURL)
  const customerProblems = await watchProblems(customer.page, baseURL ?? '')
  await login(customer.page, 'durand')
  await expect(async () => {
    await openNotifications(customer.page, 'Mes interventions')
    await expect(customer.page.getByRole('link', { name: `L'intervention ${reference} a été créée.` })).toBeVisible({ timeout: 2_000 })
  }).toPass({ timeout: DELIVERY })
  await readAll(customer.page)
  await expect(unreadLink(customer.page)).toHaveAccessibleName('Notifications')
  await expect(unreadLink(customer.page)).toHaveText('Notifications')

  // camille envoie le devis : QUOTE_SENT → notification de la cliente.
  const sent = store.page.waitForResponse(isApi('POST', /^\/api\/v1\/quotes\/\d+\/send$/))
  await store.page.getByRole('button', { name: 'Envoyer au client' }).click()
  expect((await sent).status()).toBe(200)

  // durand ne recharge rien : la pastille passe à 1 par l'interrogation périodique de E37 (AC-71).
  await customer.page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: 'Mes interventions' }).click()
  await expect(unreadLink(customer.page)).toHaveAccessibleName('Notifications, 1 non lue', { timeout: DELIVERY })
  await expect(unreadLink(customer.page)).toHaveText('Notifications1')
  await capture(customer.page, '45-pastille-une-non-lue')

  // La liste : le message tel qu'écrit par l'API, en texte, marqué « Non lue » (AC-72).
  const listResponse = customer.page.waitForResponse(isApi('GET', /^\/api\/v1\/notifications$/))
  await unreadLink(customer.page).click()
  const list = (await (await listResponse).json()) as { content: NotificationBody[] }
  const message = `Le devis ${number} (${reference}) vous a été envoyé.`
  const sentNotification = list.content.find((n) => n.message === message)
  expect(sentNotification).toMatchObject({ type: 'QUOTE_SENT', read: false })
  const row = customer.page.getByRole('row').filter({ has: customer.page.getByRole('link', { name: message, exact: true }) })
  await expect(row.getByText('Non lue', { exact: true })).toBeVisible()
  await expect(customer.page.getByRole('main').getByRole('table').getByRole('link').first()).toHaveText(message) // plus récente d'abord
  await capture(customer.page, '46-notifications-non-lue')

  // L'ouvrir : un seul POST de lecture, le devis, la pastille relue à 0 (AC-73).
  const reads: string[] = []
  customer.page.on('request', (r) => { if (r.method() === 'POST' && r.url().includes('/notifications/')) reads.push(new URL(r.url()).pathname) })
  const readResponse = customer.page.waitForResponse(isApi('POST', /^\/api\/v1\/notifications\/\d+\/read$/))
  await row.getByRole('link', { name: message, exact: true }).click()
  expect((await readResponse).status()).toBe(204)
  await expect(customer.page).toHaveURL(new RegExp(`${quotePath}$`))
  await expect(customer.page.getByRole('heading', { level: 1, name: number })).toBeVisible()
  await expect(unreadLink(customer.page)).toHaveAccessibleName('Notifications')
  expect(reads).toEqual([`/api/v1/notifications/${String(sentNotification?.id)}/read`])
  await capture(customer.page, '47-notification-ouverte-devis')

  // De retour sur la liste : « Lue » ; la rouvrir n'envoie aucune requête de lecture.
  await unreadLink(customer.page).click()
  await expect(row.getByText('Lue', { exact: true })).toBeVisible()
  await capture(customer.page, '48-notifications-lue')
  await row.getByRole('link', { name: message, exact: true }).click()
  await expect(customer.page).toHaveURL(new RegExp(`${quotePath}$`))
  expect(reads).toHaveLength(1)

  expect(customerProblems).toEqual([]) // ni violation CSP, ni erreur console, ni exception
  expect(storeProblems).toEqual([])
  await customer.context.close()
  await store.context.close()
})

test('E2E 19 — AC-71, AC-73, AC-37 : durand accepte, la pastille du magasin le dit ; durand ne peut pas lire la notification du magasin (404), qui reste non lue ; aucune violation CSP', async ({ browser, baseURL }) => {
  test.setTimeout(240_000)
  const store = await newPage(browser, baseURL)
  const storeProblems = await watchProblems(store.page, baseURL ?? '')
  await login(store.page, 'camille', '/interventions')
  const { reference, number } = await interventionWithDraft(store.page)
  await store.page.getByRole('button', { name: 'Envoyer au client' }).click()
  await expect(store.page.getByText('Envoyé', { exact: true })).toBeVisible()

  // durand accepte le devis dans son espace (spec 007).
  const customer = await newPage(browser, baseURL)
  const customerProblems = await watchProblems(customer.page, baseURL ?? '')
  await login(customer.page, 'durand')
  await customer.page.getByRole('link', { name: 'Mes devis' }).click()
  await customer.page.getByRole('link', { name: number, exact: true }).click()
  await customer.page.getByRole('button', { name: 'Accepter le devis' }).click()
  const accepted = customer.page.waitForResponse(isApi('POST', /^\/api\/v1\/quotes\/\d+\/accept$/))
  await customer.page.getByRole('button', { name: 'Confirmer' }).click()
  expect((await accepted).status()).toBe(200)

  // Le magasin : QUOTE_ACCEPTED arrive (pastille non nulle, notification non lue dans la liste).
  const message = `Le devis ${number} (${reference}) a été accepté.`
  let storeNotification: NotificationBody | undefined
  await expect(async () => {
    const listResponse = store.page.waitForResponse(isApi('GET', /^\/api\/v1\/notifications$/))
    await openNotifications(store.page, 'Interventions')
    const list = (await (await listResponse).json()) as { content: NotificationBody[] }
    storeNotification = list.content.find((n) => n.message === message)
    expect(storeNotification).toMatchObject({ type: 'QUOTE_ACCEPTED', read: false })
  }).toPass({ timeout: DELIVERY })
  await expect(unreadLink(store.page)).toHaveAccessibleName(/^Notifications, \d+ non lues?$/, { timeout: DELIVERY })
  await expect(store.page.getByRole('row').filter({ hasText: message }).getByText('Non lue', { exact: true })).toBeVisible()
  await capture(store.page, '49-notifications-magasin')
  const otherId = String(storeNotification?.id)

  // durand ouvre une de ses notifications ; la requête de lecture est détournée vers celle du magasin (IDOR) :
  // l'API répond 404, comme pour une notification inexistante.
  await expect(async () => {
    await openNotifications(customer.page, 'Mes interventions')
    await expect(customer.page.getByRole('link', { name: `L'intervention ${reference} a été créée.` })).toBeVisible({ timeout: 2_000 })
  }).toPass({ timeout: DELIVERY })
  await customer.page.route(/\/api\/v1\/notifications\/\d+\/read$/, (route) => route.continue({ url: route.request().url().replace(/\/notifications\/\d+\/read$/, `/notifications/${otherId}/read`) }), { times: 1 })
  const hijacked = customer.page.waitForResponse(isApi('POST', new RegExp(`^/api/v1/notifications/${otherId}/read$`)))
  await customer.page.getByRole('link', { name: `L'intervention ${reference} a été créée.` }).click()
  const refused = await hijacked
  expect(refused.status()).toBe(404)
  expect(((await refused.json()) as { code: string }).code).toBe('NOT_FOUND')
  await expect(customer.page.getByTestId('user-name')).toHaveText(ACCOUNTS.durand.name) // session conservée

  // La notification du magasin n'a pas bougé.
  const after = store.page.waitForResponse(isApi('GET', /^\/api\/v1\/notifications$/))
  await openNotifications(store.page, 'Interventions')
  const stillUnread = ((await (await after).json()) as { content: NotificationBody[] }).content.find((n) => String(n.id) === otherId)
  expect(stillUnread?.read).toBe(false)

  // Le 404 détourné laisse en console « Failed to load resource » (attendu) ; aucune violation CSP ni exception.
  expect(customerProblems.filter((problem) => !problem.includes('404'))).toEqual([])
  expect(storeProblems).toEqual([])
  await customer.context.close()
  await store.context.close()
})
