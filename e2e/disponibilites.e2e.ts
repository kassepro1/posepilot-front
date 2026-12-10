import { expect, test, type Browser, type Page, type Response } from '@playwright/test'
import { ACCOUNTS, CAPTURES, acceptQuoteAsStore, capture, inDays, login, navEntries, watchProblems, weekdayFrom } from './support'

// Spec 008, contre la vraie pile : disponibilités de martin (semaine type, absence), effet sur la planification
// par camille, conflit avec un rendez-vous déjà pris, cloisonnement. Données : graine de démonstration (martin a
// INT-2026-0005 le matin d'aujourd'hui + 2) ; martin n'ajoute que des demi-journées et des absences sur des dates
// qu'aucun autre E2E n'utilise (leçon L22). Rejouer = pile neuve (AGENTS.md §2).

async function newPage(browser: Browser, baseURL: string | undefined) {
  const context = await browser.newContext({ baseURL })
  return { context, page: await context.newPage() }
}

const frenchDate = (iso: string) => iso.split('-').reverse().join('/')

const apiCall = (method: string, path: RegExp) => (r: Response) => r.request().method() === method && path.test(new URL(r.url()).pathname)

async function openMyAvailability(page: Page) {
  await page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: 'Mes disponibilités' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Mes disponibilités' })).toBeVisible()
}

test('E2E 15 — AC-65, AC-66, AC-68, AC-69 : martin coche le samedi après-midi et pose un congé ; camille ne le voit plus proposé ce jour-là ; aucune violation CSP', async ({ browser, baseURL }) => {
  const offset = weekdayFrom(35)
  const leave = inDays(offset)
  const control = inDays(offset + 7) // même jour de la semaine, sans absence
  const reason = CAPTURES ? 'Congé familial' : 'Congé E2E' // captures : un motif de démo lisible

  // martin, dans son espace : la semaine type.
  const artisan = await newPage(browser, baseURL)
  const artisanProblems = await watchProblems(artisan.page, baseURL ?? '')
  const page = artisan.page
  await login(page, 'martin')
  expect(await navEntries(page)).toEqual(['Mes rendez-vous', 'Mon planning', 'Mes disponibilités', 'Mon profil'])
  await openMyAvailability(page)
  const grid = page.getByRole('table', { name: 'Semaine type' })
  await expect(grid.getByRole('checkbox', { name: 'Lundi matin' })).toBeChecked() // modèle par défaut
  await expect(grid.getByRole('checkbox', { name: 'Samedi après-midi' })).not.toBeChecked()
  await grid.getByRole('checkbox', { name: 'Samedi après-midi' }).check()
  const weeklyResponse = page.waitForResponse(apiCall('PUT', /\/availability\/weekly$/))
  await page.getByRole('button', { name: 'Enregistrer la semaine type' }).click()
  const weeklyReply = await weeklyResponse
  expect(weeklyReply.status()).toBe(200)
  const weeklyBody = weeklyReply.request().postDataJSON() as { weekly: { dayOfWeek: string; slot: string }[]; version: number }
  expect(weeklyBody.weekly).toContainEqual({ dayOfWeek: 'SATURDAY', slot: 'AFTERNOON' })
  expect(typeof weeklyBody.version).toBe('number')
  await expect(page.getByRole('status').filter({ hasText: 'Semaine type enregistrée.' })).toBeVisible()
  await capture(page, '39-mes-disponibilites')

  // Absence : validation locale sous le champ, aucune requête (AC-66).
  const posts: string[] = []
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().includes('/unavailabilities')) posts.push(r.url()) })
  const form = page.getByRole('form', { name: 'Déclarer une absence' })
  await form.getByLabel('Du').fill(inDays(-1))
  await form.getByLabel('Au').fill(inDays(-3))
  await form.getByRole('button', { name: 'Déclarer l’absence' }).click()
  await expect(form.getByLabel('Du')).toHaveAccessibleDescription('Choisissez aujourd’hui ou une date à venir.')
  await expect(form.getByLabel('Au')).toHaveAccessibleDescription('La date de fin doit être égale ou postérieure à la date de début.')
  expect(posts).toEqual([])
  await capture(page, '40-absence-validation')

  // Un jour de congé, journée entière : POST avec slot null ; la liste se met à jour (AC-66, AC-68).
  await form.getByLabel('Du').fill(leave)
  await form.getByLabel('Au').fill(leave)
  await form.getByLabel('Motif (facultatif)').fill(reason)
  const addResponse = page.waitForResponse(apiCall('POST', /\/unavailabilities$/))
  await form.getByRole('button', { name: 'Déclarer l’absence' }).click()
  const addReply = await addResponse
  expect(addReply.status()).toBe(201)
  expect(addReply.request().postDataJSON()).toStrictEqual({ dateFrom: leave, dateTo: leave, slot: null, reason })
  const absences = page.getByRole('table', { name: 'Absences prévues' })
  await expect(absences.getByRole('row').filter({ hasText: `Le ${frenchDate(leave)}` })).toContainText(`Journées entières${reason}`)
  await expect(form.getByLabel('Du')).toHaveValue('')
  await capture(page, '41-absence-posee')
  expect(artisanProblems).toEqual([])
  await artisan.context.close()

  // camille : une intervention de cuisine neuve, devis accepté (D17), puis la planification.
  const store = await newPage(browser, baseURL)
  const storeProblems = await watchProblems(store.page, baseURL ?? '')
  const shop = store.page
  await login(shop, 'camille', '/interventions')
  await shop.getByRole('link', { name: 'Nouvelle intervention' }).click()
  await shop.getByLabel('Rechercher un client').fill('Durand')
  await expect(shop.getByRole('option', { name: 'Mme Durand · durand@example.org' })).toBeAttached()
  await shop.getByLabel('Client', { exact: true }).selectOption({ label: 'Mme Durand · durand@example.org' })
  await shop.getByLabel('Métier').selectOption({ label: 'Cuisine' })
  await shop.getByRole('button', { name: 'Créer l’intervention' }).click()
  await expect(shop).toHaveURL(/\/interventions\/\d+$/)
  await acceptQuoteAsStore(shop)
  await shop.getByRole('button', { name: 'Planifier' }).click()
  await shop.getByLabel('Créneau').selectOption('MORNING')

  // Témoin : une semaine plus tard, même demi-journée, martin est proposé.
  const controlList = shop.waitForResponse((r) => r.url().includes('/available-artisans') && r.url().includes(`date=${control}`))
  await shop.getByLabel('Date d’intervention').fill(control)
  expect((await controlList).status()).toBe(200)
  await expect(shop.getByRole('option', { name: 'Atelier Martin' })).toBeAttached()

  // Le jour du congé : E5 ne le propose plus ; le front n'a rien filtré, il affiche la réponse.
  const leaveList = shop.waitForResponse((r) => r.url().includes('/available-artisans') && r.url().includes(`date=${leave}`))
  await shop.getByLabel('Date d’intervention').fill(leave)
  const proposed = (await (await leaveList).json()) as { name: string }[]
  expect(proposed.map((a) => a.name)).not.toContain('Atelier Martin')
  expect(proposed.map((a) => a.name)).toContain('Cuisines Bernard')
  await expect(shop.getByRole('option', { name: 'Cuisines Bernard' })).toBeAttached()
  await expect(shop.getByRole('option', { name: 'Atelier Martin' })).toHaveCount(0)
  await capture(shop, '42-planification-sans-martin')
  await shop.getByRole('button', { name: 'Fermer' }).click()

  // Côté magasin, depuis la fiche : les mêmes disponibilités (AC-69).
  await shop.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: 'Artisans' }).click()
  await shop.getByRole('link', { name: 'Atelier Martin' }).click()
  await shop.getByRole('link', { name: 'Disponibilités' }).click()
  await expect(shop.getByRole('heading', { level: 1, name: 'Disponibilités' })).toBeVisible()
  await expect(shop.getByRole('link', { name: '← Atelier Martin' })).toBeVisible()
  await expect(shop.getByRole('table', { name: 'Semaine type' }).getByRole('checkbox', { name: 'Samedi après-midi' })).toBeChecked()
  await expect(shop.getByRole('table', { name: 'Absences prévues' })).toContainText(reason)
  await capture(shop, '43-disponibilites-magasin')
  expect(storeProblems).toEqual([]) // ni violation CSP, ni erreur console, ni exception
  await store.context.close()
})

test('E2E 16 — AC-67 : une absence sur un rendez-vous déjà pris affiche le conflit, ses liens, et aucun moyen de forcer', async ({ page, baseURL }) => {
  const problems = await watchProblems(page, baseURL ?? '')
  const busyDay = inDays(2) // INT-2026-0005 : martin, aujourd'hui + 2, matin (graine)
  await login(page, 'martin')
  await openMyAvailability(page)

  const form = page.getByRole('form', { name: 'Déclarer une absence' })
  await form.getByLabel('Du').fill(busyDay)
  await form.getByLabel('Au').fill(busyDay)
  await form.getByLabel('Demi-journées').selectOption({ label: 'Matin' })
  await form.getByLabel('Motif (facultatif)').fill('Rendez-vous médical')
  const response = page.waitForResponse(apiCall('POST', /\/unavailabilities$/))
  await form.getByRole('button', { name: 'Déclarer l’absence' }).click()
  const reply = await response
  expect(reply.status()).toBe(409)
  const body = (await reply.json()) as { code: string; detail: string; conflicts: { interventionId: number; reference: string; scheduledDate: string; slot: string }[] }
  expect(body.code).toBe('UNAVAILABILITY_CONFLICT')
  expect(body.conflicts).toContainEqual(expect.objectContaining({ reference: 'INT-2026-0005', scheduledDate: busyDay, slot: 'MORNING' }))

  const alert = page.getByRole('alert')
  await expect(alert).toContainText(body.detail)
  const conflicts = alert.getByRole('list', { name: 'Rendez-vous en conflit' }).getByRole('listitem')
  await expect(conflicts).toHaveCount(body.conflicts.length)
  const first = body.conflicts[0]
  await expect(conflicts.first()).toHaveText(`${first?.reference ?? '?'} · ${frenchDate(first?.scheduledDate ?? '')} matin`)
  await expect(alert.getByRole('link', { name: 'INT-2026-0005' })).toHaveAttribute('href', `/interventions/${String(first?.interventionId)}`)
  await expect(alert).toContainText('déplanifiez ou replanifiez d’abord ces rendez-vous')
  await expect(page.getByRole('button', { name: /forcer|ignorer|outre|quand même/i })).toHaveCount(0)
  await expect(form.getByLabel('Du')).toHaveValue(busyDay) // saisie conservée
  await expect(page.getByRole('table', { name: 'Absences prévues' }).getByText('Rendez-vous médical')).toHaveCount(0)
  await capture(page, '44-conflit-absence')

  // Le lien mène à l'intervention (l'API cloisonne : c'est un rendez-vous de martin).
  await alert.getByRole('link', { name: 'INT-2026-0005' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'INT-2026-0005' })).toBeVisible()

  // Seule trace admise : le 409 voulu ci-dessus ; aucune violation CSP, aucune exception.
  expect(problems.filter((problem) => !/Failed to load resource: .*status of 409/.test(problem))).toEqual([])
})

test('E2E 17 — AC-69, AC-37 : martin ne peut pas ouvrir les disponibilités de bernard (404), sans aucun 403', async ({ browser, baseURL, page }) => {
  // L'adresse de la fiche de bernard, lue par le magasin.
  const store = await newPage(browser, baseURL)
  await login(store.page, 'camille', '/artisans')
  const bernardHref = (await store.page.getByRole('link', { name: 'Cuisines Bernard' }).getAttribute('href')) ?? ''
  expect(bernardHref).toMatch(/^\/artisans\/\d+$/)
  await store.context.close()

  const problems = await watchProblems(page, baseURL ?? '')
  const refused: string[] = []
  page.on('response', (r) => { if (r.status() === 403 && new URL(r.url()).pathname.startsWith('/api/')) refused.push(new URL(r.url()).pathname) })
  await login(page, 'martin')

  const other = page.waitForResponse((r) => r.url().endsWith(`/api/v1${bernardHref}/availability`))
  await page.goto(`${bernardHref}/availability`)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  const notFound = await other
  expect(notFound.status()).toBe(404)
  const { detail, code } = (await notFound.json()) as { detail: string; code: string }
  expect(code).toBe('NOT_FOUND')
  await expect(page.getByRole('alert')).toHaveText(detail)
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(0)
  await expect(page.getByRole('table')).toHaveCount(0)
  await expect(page.getByText('Cuisines Bernard')).toHaveCount(0)
  await expect(page.getByTestId('user-name')).toHaveText(ACCOUNTS.martin.name)

  expect(refused).toEqual([])
  // Seule trace admise : les 404 voulus (disponibilités et nom de la fiche) ; aucune violation CSP ni exception.
  expect(problems.filter((problem) => !/Failed to load resource: .*status of 404/.test(problem))).toEqual([])
})
