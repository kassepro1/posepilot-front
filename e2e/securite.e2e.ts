import { expect, test, type Page } from '@playwright/test'
import { ACCOUNTS, KEYCLOAK, acceptQuoteAsStore, inDays, login, navEntries, revokeSessions, watchProblems, weekdayFrom, type Username } from './support'

// Spec 004 (T19), contre la vraie pile : Keycloak, API, nginx du front. Un test par point demandé.
// Données : graine de démonstration de l'API (R__seed_demo.sql), pile neuve (`down -v`) ou rejouée.

const RATE_LIMITED = 'Trop de requêtes. Patientez un instant avant de réessayer.'

/**
 * Identifiant (dans l'URL) d'une intervention, lu dans la liste affichée. Jamais de `page.goto` après la
 * connexion : les jetons sont en mémoire, un rechargement repasse par Keycloak (plan 004 §3).
 */
async function interventionPath(page: Page, reference: string) {
  const href = await page.getByRole('link', { name: reference, exact: true }).getAttribute('href')
  expect(href).toMatch(/^\/interventions\/\d+$/)
  return href ?? ''
}

test('E2E 1 — AC-34, AC-38, AC-80 : connexion réelle (code + PKCE) de chaque rôle, menu, nom et rôle dans la barre', async ({ browser, baseURL }) => {
  const expected: Record<Username, { nav: string[]; home: RegExp | string }> = {
    // Devis : spec 007 ; tableau de bord (accueil) et planning : spec 010 (AC-80).
    admin: { nav: ['Tableau de bord', 'Interventions', 'Planning', 'Devis', 'Clients', 'Artisans'], home: '/dashboard' },
    camille: { nav: ['Tableau de bord', 'Interventions', 'Planning', 'Devis', 'Clients', 'Artisans'], home: '/dashboard' },
    // Espace intervenant (spec 006), planning (010), disponibilités (008).
    martin: { nav: ['Mes rendez-vous', 'Mon planning', 'Mes disponibilités', 'Mon profil'], home: '/my/appointments' },
    bernard: { nav: ['Mes rendez-vous', 'Mon planning', 'Mes disponibilités', 'Mon profil'], home: '/my/appointments' },
    nouveau: { nav: ['Mes rendez-vous', 'Mon planning', 'Mes disponibilités', 'Mon profil'], home: '/my/appointments' },
    durand: { nav: ['Mes interventions', 'Mes devis'], home: '/my/interventions' }, // espace client (spec 005), devis (007)
    lambert: { nav: ['Mes interventions', 'Mes devis'], home: '/my/interventions' },
  }
  for (const [username, { nav, home }] of Object.entries(expected) as [Username, (typeof expected)[Username]][]) {
    const context = await browser.newContext({ baseURL })
    const page = await context.newPage()
    const authorize: string[] = []
    page.on('request', (request) => { if (request.url().includes('/protocol/openid-connect/auth?')) authorize.push(request.url()) })

    await login(page, username)

    const params = new URL(authorize[0] ?? 'http://x').searchParams
    expect(params.get('response_type'), username).toBe('code')
    expect(params.get('code_challenge_method'), username).toBe('S256')
    expect(params.get('code_challenge'), username).toMatch(/^[\w-]{43}$/)
    expect(new URL(page.url()).pathname, username).toBe(home)
    expect(await navEntries(page), username).toEqual(nav)
    await expect(page.getByRole('banner'), username).toContainText(`${ACCOUNTS[username].name} · ${ACCOUNTS[username].role}`)
    await expect(page.getByRole('link', { name: 'Se déconnecter' }), username).toBeVisible()
    if (nav.length === 0) await expect(page.getByText('Aucun écran n’est encore disponible pour votre compte.'), username).toBeVisible()
    await context.close()
  }
})

test('E2E 2 — AC-38, AC-37 : martin ne voit que ses interventions ; l’URL d’une intervention d’un autre affiche le 404 de l’API', async ({ browser, baseURL, page }) => {
  const store = await browser.newContext({ baseURL })
  const storePage = await store.newPage()
  await login(storePage, 'camille', '/interventions')
  const bernardsIntervention = await interventionPath(storePage, 'INT-2026-0008')
  await store.close()

  await login(page, 'martin', '/interventions')
  const rows = page.getByRole('table').getByRole('link')
  await expect(rows).toHaveText(['INT-2026-0005', 'INT-2026-0010'], { useInnerText: true })

  // URL saisie à la main : rechargement complet → /login → Keycloak rend la main sans mot de passe (session SSO)
  // → retour sur l'URL voulue, qui affiche le refus de l'API.
  const detail = page.waitForResponse((response) => response.url().endsWith(`/api/v1${bernardsIntervention}`))
  await page.goto(bernardsIntervention)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  const notFound = await detail
  expect(notFound.status()).toBe(404)
  expect(new URL(page.url()).pathname).toBe(bernardsIntervention)
  const { detail: notFoundDetail, code } = (await notFound.json()) as { detail: string; code: string }
  expect(code).toBe('NOT_FOUND')
  await expect(page.getByRole('alert')).toHaveText(notFoundDetail)
  await expect(page.getByRole('heading', { name: 'INT-2026-0008' })).toHaveCount(0)
  await expect(page.getByText('Mme Robin')).toHaveCount(0)
})

// Spec 005 : le CUSTOMER a désormais E1 (« soi ») ; l'écran de pilotage qui lui reste refusé est « Clients » (E12).
test('E2E 3 — AC-37 : un CUSTOMER sur un écran de pilotage voit le refus 403 de l’API, session conservée', async ({ page }) => {
  const list = page.waitForResponse((response) => new URL(response.url()).pathname === '/api/v1/customers')
  await login(page, 'durand', '/customers') // l'écran n'est pas dans son menu : URL saisie à la main
  const refusal = await list
  expect(refusal.status()).toBe(403)
  const { detail } = (await refusal.json()) as { detail: string }
  await expect(page.getByRole('alert')).toHaveText(detail)
  await expect(page.getByTestId('user-name')).toHaveText(ACCOUNTS.durand.name)
  expect(new URL(page.url()).pathname).toBe('/customers')
})

test('E2E 4 — AC-36 : session révoquée chez Keycloak → renouvellement refusé → /login « session expirée », sans boucle', async ({ page, request }) => {
  await page.clock.install() // l'horloge du navigateur seulement : Keycloak et l'API gardent la leur
  await login(page, 'camille', '/interventions')
  await expect(page.getByRole('link', { name: 'INT-2026-0001', exact: true })).toBeVisible()

  await revokeSessions(request, 'camille')
  const keycloakCalls: string[] = []
  page.on('request', (r) => { if (r.url().startsWith(KEYCLOAK)) keycloakCalls.push(`${r.method()} ${new URL(r.url()).pathname}`) })
  const refresh = page.waitForResponse((r) => r.url().endsWith('/protocol/openid-connect/token') && r.request().method() === 'POST')
  await page.clock.fastForward('04:30') // le renouvellement part une minute avant l'expiration (5 min)

  expect((await refresh).status()).toBe(400) // jeton de rafraîchissement refusé : session fermée côté Keycloak
  await expect(page).toHaveURL(/\/login\?expired=1$/)
  await expect(page.getByText('Votre session a expiré. Reconnectez-vous.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'INT-2026-0001' })).toHaveCount(0)

  await page.clock.fastForward('10:00') // pas de boucle : ni nouvelle redirection, ni nouvel appel à Keycloak
  await page.waitForTimeout(1500)
  await expect(page).toHaveURL(/\/login\?expired=1$/)
  expect(keycloakCalls).toEqual(['POST /realms/posepilot/protocol/openid-connect/token'])
})

test('E2E 5 — AC-40 : déconnexion → session Keycloak fermée, retour arrière sans donnée', async ({ page }) => {
  await login(page, 'camille', '/interventions')
  await expect(page.getByRole('link', { name: 'INT-2026-0001', exact: true })).toBeVisible()

  await page.getByRole('link', { name: 'Se déconnecter' }).click()
  await page.waitForURL((url) => url.origin !== KEYCLOAK && url.pathname === '/login')
  await expect(page.getByRole('button', { name: 'Se connecter' })).toBeVisible()

  // Historique : [app /login] → [Keycloak, autorisation] → [/interventions, qui a remplacé /auth/callback?code=…]
  // → remplacée par la déconnexion Keycloak, qui ramène sur [/login]. Le retour arrière tombe donc sur l'autorisation
  // Keycloak, jamais sur /auth/callback (un code déjà consommé qu'on rejouerait).
  const visited: string[] = []
  page.on('framenavigated', (frame) => { if (frame === page.mainFrame()) visited.push(frame.url()) })
  await page.goBack()
  await page.waitForURL(`${KEYCLOAK}/realms/posepilot/protocol/openid-connect/auth?**`)
  // La session Keycloak est fermée : le mot de passe est redemandé (pas de retour silencieux), et rien de l'application.
  await expect(page.locator('#password')).toBeVisible()
  await expect(page.locator('#password')).toHaveValue('')
  await expect(page.getByText('INT-2026-0001')).toHaveCount(0)
  expect(visited.filter((url) => new URL(url).pathname.startsWith('/auth/callback'))).toEqual([])

  // En avant : la page de connexion de l'application, sans donnée.
  await page.goForward()
  await page.waitForURL((url) => url.origin !== KEYCLOAK && url.pathname === '/login')
  await expect(page.getByRole('button', { name: 'Se connecter' })).toBeVisible()
  await expect(page.getByText('INT-2026-0001')).toHaveCount(0)
})

test('E2E 6 — AC-41, AC-82 : parcours complet sans erreur ni violation CSP ; nonce présent, scripts chargés avec SRI', async ({ page, baseURL }) => {
  const problems = await watchProblems(page, baseURL ?? '')
  const csp: string[] = []
  page.on('response', (r) => { if (r.request().resourceType() === 'document' && r.url().startsWith(baseURL ?? '')) csp.push(r.headers()['content-security-policy'] ?? '') })

  await login(page, 'camille', '/interventions')
  const nonce = await page.locator('meta[property="csp-nonce"]').getAttribute('content')
  expect(nonce).toMatch(/^[0-9a-f]{32}$/)
  expect(csp.at(-1)).toContain(`'nonce-${nonce ?? ''}'`)
  expect(await page.locator('style[data-emotion]').evaluateAll((styles) => styles.map((s) => (s as HTMLStyleElement).nonce))).toEqual(expect.arrayContaining([nonce]))
  const subresources = await page.locator('script[src], link[rel="stylesheet"]').evaluateAll((els) =>
    els.map((el) => ({ integrity: (el as HTMLScriptElement).integrity, url: (el as HTMLScriptElement).src || (el as HTMLLinkElement).href })))
  expect(subresources.length).toBeGreaterThanOrEqual(2)
  for (const { integrity } of subresources) expect(integrity).toMatch(/^sha384-[A-Za-z0-9+/]{64}$/)
  const loaded = await page.evaluate(() => performance.getEntriesByType('resource').map((e) => e.name))
  for (const { url } of subresources) expect(loaded).toContain(url)

  await page.getByRole('link', { name: 'INT-2026-0001', exact: true }).click()
  await acceptQuoteAsStore(page) // spec 007 (D17) : planifier exige un devis accepté ; parcours du devis compris
  await page.getByRole('button', { name: 'Planifier' }).click()
  await page.getByLabel('Date d’intervention').fill(inDays(weekdayFrom(10))) // jour ouvré : semaine type par défaut (spec 008)
  await page.getByLabel('Créneau').selectOption('MORNING')
  await expect(page.getByLabel('Artisan disponible')).toBeEnabled()
  await page.getByRole('button', { name: 'Fermer' }).click()
  await page.getByRole('link', { name: 'Artisans' }).click()
  await expect(page.getByRole('cell', { name: 'Atelier Martin' })).toBeVisible()
  await page.getByRole('link', { name: 'Se déconnecter' }).click()
  await page.waitForURL((url) => url.origin !== KEYCLOAK && url.pathname === '/login')

  expect(problems).toEqual([])
})

test('E2E 7 — AC-81 : une rafale d’écritures sature nginx ; le detail du 429 s’affiche, sans relance', async ({ page }) => {
  await login(page, 'camille', '/interventions')
  await page.getByRole('link', { name: 'INT-2026-0002', exact: true }).click()
  await acceptQuoteAsStore(page) // spec 007 (D17) : sans devis accepté, ni formulaire ni hold
  await page.getByRole('button', { name: 'Planifier' }).click()
  await page.getByLabel('Date d’intervention').fill(inDays(weekdayFrom(10))) // jour ouvré : semaine type par défaut (spec 008)
  await page.getByLabel('Créneau').selectOption('MORNING')
  await expect(page.getByRole('option', { name: 'Bains Moreau' })).toBeAttached()

  const holds: number[] = []
  page.on('response', (r) => { if (r.request().method() === 'POST' && r.url().endsWith('/holds')) holds.push(r.status()) })
  // Rafale d'écritures depuis la même adresse (zone api_write : 5 r/s, rafale 10), entretenue pendant la pose du hold.
  // Continue, sans lots : 8 envois indépendants qui s'enchaînent chacun sans attendre les autres. Avec des lots
  // (`Promise.all` puis le suivant), le jeton se reconstituait pendant l'attente du lot le plus lent et le hold passait.
  const burst = { on: true, limited: false }
  const sender = async () => {
    while (burst.on) {
      const response = await page.request.post('/api/v1/csp-reports', { data: {}, failOnStatusCode: false })
      if (response.status() === 429) burst.limited = true
    }
  }
  const flood = Promise.all(Array.from({ length: 8 }, sender))
  // Sonde : nginx répond déjà 429 au moment où le hold part.
  await expect.poll(() => burst.limited, { timeout: 10_000 }).toBe(true)
  await page.getByLabel('Artisan disponible').selectOption({ label: 'Bains Moreau' })

  await expect(page.getByRole('alert')).toHaveText(RATE_LIMITED)
  burst.on = false
  await flood
  await page.waitForTimeout(2000) // TanStack Query ou le client relanceraient ici
  expect(holds).toEqual([429])
  await expect(page.getByTestId('user-name')).toHaveText(ACCOUNTS.camille.name) // session conservée
})

test('E2E 8 — AC-35 : après connexion, aucun jeton dans localStorage, sessionStorage ni les cookies de l’application', async ({ page, context, baseURL }) => {
  const tokens: string[] = []
  page.on('response', async (r) => {
    if (r.url().endsWith('/protocol/openid-connect/token') && r.ok()) {
      const body = (await r.json()) as Record<string, unknown>
      for (const key of ['access_token', 'refresh_token', 'id_token']) if (typeof body[key] === 'string') tokens.push(body[key])
    }
  })
  await login(page, 'camille', '/interventions')
  await expect(page.getByRole('link', { name: 'INT-2026-0001', exact: true })).toBeVisible()
  expect(tokens).toHaveLength(3)

  /* eslint-disable no-restricted-properties -- le test inspecte justement les stockages du navigateur */
  const storage = await page.evaluate(() => ({
    local: Object.entries(window.localStorage),
    session: Object.entries(window.sessionStorage),
  }))
  /* eslint-enable no-restricted-properties */
  expect(storage.local).toEqual([])
  const sessionText = JSON.stringify(storage.session)
  const cookies = await context.cookies()
  const appCookies = await context.cookies(baseURL ?? '')
  for (const token of tokens) {
    const signature = token.split('.').at(-1) ?? token
    expect(sessionText).not.toContain(signature)
    for (const cookie of cookies) expect(cookie.value, cookie.name).not.toContain(signature)
  }
  expect(appCookies.map((c) => c.name)).toEqual([]) // aucun cookie n'accompagne les requêtes de l'application
})
