import { expect, test, type Browser, type Page } from '@playwright/test'
import { ACCOUNTS, CAPTURES, capture, inDays, login, navEntries, uniqueSiret, watchProblems } from './support'

// Spec 006, contre la vraie pile : invitation d'un intervenant, lien de compte par code, dossier, contrôle.
//
// REJOUABILITÉ. E2E 11 lie le compte `nouveau` à une fiche ; un compte lié ne se relie pas
// (`409 ACCOUNT_ALREADY_LINKED`) et un code est à usage unique. La suite se joue donc sur une pile NEUVE :
// `docker compose -p posepilot-e2e down -v` puis `up` (ce que fait le job CI `e2e`, qui part de zéro).
// Sur une pile déjà jouée, E2E 11 s'arrête dès la connexion de `nouveau` avec ce message.
// Le reste des données est neuf à chaque exécution (nom horodaté, SIRET unique).

const PILE_NEUVE = 'le compte nouveau est déjà lié à une fiche : rejouer sur une pile neuve (docker compose -p posepilot-e2e down -v, puis up)'

async function newPage(browser: Browser, baseURL: string | undefined) {
  const context = await browser.newContext({ baseURL })
  return { context, page: await context.newPage() }
}

const mainButtons = (page: Page) => page.getByRole('main').getByRole('button')

test('E2E 11 — AC-49 à AC-54 : camille invite un auto-entrepreneur, nouveau lie son compte, complète et soumet, camille valide', async ({ browser, baseURL }) => {
  // Captures : un artisan de démo lisible (SIRET valide, absent de la graine) ; sinon horodaté et unique.
  const stamp = Date.now().toString(36)
  const name = CAPTURES ? 'Pose Express Lyon' : `Pose Express ${stamp}`
  const siret = CAPTURES ? '45312876400017' : uniqueSiret()
  const insurance = CAPTURES ? 'AXA-DEC-2026-0417' : `AXA-${stamp}`

  // — Magasin : inviter un auto-entrepreneur.
  const store = await newPage(browser, baseURL)
  const storeProblems = await watchProblems(store.page, baseURL ?? '')
  await login(store.page, 'camille', '/artisans')
  await expect(store.page.getByRole('heading', { level: 1, name: 'Artisans' })).toBeVisible()
  await expect(store.page.getByRole('table')).toBeVisible()
  await capture(store.page, '18-artisans')

  await store.page.getByLabel('Nom').fill(name)
  await store.page.getByRole('radio', { name: 'Auto-entrepreneur' }).check()
  await store.page.getByLabel('SIRET').fill('812 345 676 00018') // clé fausse : refusée avant tout envoi
  await store.page.getByRole('button', { name: 'Ajouter l’artisan' }).click()
  await expect(store.page.getByLabel('SIRET')).toHaveAttribute('aria-invalid', 'true')
  await expect(store.page.getByLabel('SIRET')).toHaveAccessibleDescription('Ce SIRET n’est pas valide : la clé de contrôle ne correspond pas.')
  await expect(store.page.getByRole('group', { name: 'Métiers' })).toHaveAccessibleDescription('Choisissez au moins un métier.')
  await capture(store.page, '19-inviter-validation')

  await store.page.getByLabel('SIRET').fill(siret.replace(/^(\d{3})(\d{3})(\d{3})/, '$1 $2 $3 '))
  await store.page.getByRole('checkbox', { name: 'Cuisine' }).check()
  await store.page.getByRole('checkbox', { name: 'Revêtement de sol' }).check()
  await store.page.getByLabel('Téléphone').fill('0699001122')
  const created = store.page.waitForResponse((r) => r.url().endsWith('/api/v1/artisans') && r.request().method() === 'POST')
  await store.page.getByRole('button', { name: 'Ajouter l’artisan' }).click()
  const creation = await created
  expect(creation.status()).toBe(201)
  expect(creation.request().postDataJSON()).toEqual({ name, trades: ['KITCHEN', 'FLOORING'], phone: '0699001122', engagementType: 'SELF_EMPLOYED', siret })
  await expect(store.page.getByRole('row').filter({ hasText: name })).toContainText('Invité')

  // — Fiche : générer le code, affiché une seule fois.
  await store.page.getByRole('link', { name: 'Ouvrir sa fiche' }).click()
  await expect(store.page.getByRole('heading', { level: 1, name })).toBeVisible()
  const issued = store.page.waitForResponse((r) => r.url().endsWith('/invitation') && r.request().method() === 'POST')
  await store.page.getByRole('button', { name: 'Générer un code d’invitation' }).click()
  expect((await issued).status()).toBe(201)
  const panel = store.page.getByRole('region', { name: 'Code d’invitation' })
  await expect(panel).toContainText('Ce code ne s’affichera qu’une fois.')
  const code = (await panel.locator('code').innerText()).trim()
  expect(code.length).toBeGreaterThanOrEqual(20)
  await capture(store.page, '20-code-invitation')
  // Ni dans l'URL ni dans un stockage du navigateur.
  expect(store.page.url()).not.toContain(code)
  /* eslint-disable no-restricted-properties -- le test inspecte justement les stockages du navigateur */
  const storage = await store.page.evaluate(() => JSON.stringify([Object.entries(window.localStorage), Object.entries(window.sessionStorage)]))
  /* eslint-enable no-restricted-properties */
  expect(storage).not.toContain(code)
  const fichePath = new URL(store.page.url()).pathname

  // — Intervenant : lier son compte avec le code, compléter, soumettre.
  const artisan = await newPage(browser, baseURL)
  const artisanProblems = await watchProblems(artisan.page, baseURL ?? '')
  await login(artisan.page, 'nouveau')
  await expect(artisan.page).toHaveURL(/\/my\/appointments$/)
  expect(await navEntries(artisan.page)).toEqual(['Mes rendez-vous', 'Mon planning', 'Mes disponibilités', 'Mon profil']) // disponibilités : spec 008 ; planning : spec 010
  await expect(artisan.page.getByText('Aucun rendez-vous à venir.')).toBeVisible()
  await artisan.page.getByRole('link', { name: 'Mon profil' }).click()
  await expect(artisan.page.getByRole('heading', { level: 1, name: 'Mon profil' })).toBeVisible()
  if ((await artisan.page.getByRole('button', { name: 'Lier mon compte' }).count()) === 0) throw new Error(PILE_NEUVE)
  await capture(artisan.page, '21-lier-mon-compte')

  await artisan.page.getByLabel('Code d’invitation').fill(code)
  const link = artisan.page.waitForResponse((r) => r.url().endsWith('/api/v1/me/artisan-link'))
  await artisan.page.getByRole('button', { name: 'Lier mon compte' }).click()
  expect((await link).status()).toBe(200)
  await expect(artisan.page.getByText('Pièces attendues', { exact: true })).toBeVisible()
  await expect(artisan.page.getByRole('region', { name: 'Profil' })).toContainText(name)
  await expect(artisan.page.getByRole('list', { name: 'Ce qui manque au dossier' })).toBeVisible()
  await capture(artisan.page, '22-mon-profil-pieces')

  const documentForm = artisan.page.getByRole('form', { name: 'Déclarer une pièce' })
  for (const [type, reference, expiresOn] of [
    ['Assurance décennale', insurance, inDays(200)],
    ['Extrait Kbis', `RCS Lyon ${siret.slice(0, 9)}`, ''],
  ] as const) {
    await documentForm.getByLabel('Type de pièce').selectOption({ label: type })
    await documentForm.getByLabel('Référence').fill(reference)
    if (expiresOn) await documentForm.getByLabel('Date d’expiration').fill(expiresOn)
    const saved = artisan.page.waitForResponse((r) => r.url().includes('/documents/') && r.request().method() === 'PUT')
    await documentForm.getByRole('button', { name: 'Enregistrer la pièce' }).click()
    expect((await saved).status()).toBe(200)
    await expect(artisan.page.getByRole('table', { name: 'Pièces déclarées' })).toContainText(reference)
  }
  await expect(artisan.page.getByText('Le dossier est complet.')).toBeVisible()
  await capture(artisan.page, '23-mon-profil-complet')
  const submitted = artisan.page.waitForResponse((r) => r.url().endsWith('/onboarding/submit'))
  await artisan.page.getByRole('button', { name: 'Soumettre mon dossier' }).click()
  expect((await submitted).status()).toBe(200)
  await expect(artisan.page.getByText('À contrôler', { exact: true })).toBeVisible()
  await expect(mainButtons(artisan.page)).toHaveCount(0) // lecture seule : allowedActions []
  await capture(artisan.page, '24-dossier-soumis')
  expect(artisanProblems).toEqual([])
  await artisan.context.close()

  // — Magasin : retrouver le dossier à contrôler, ouvrir le refus, puis valider.
  await store.page.getByRole('link', { name: '← Artisans' }).click()
  await store.page.getByLabel('Statut').selectOption({ label: 'À contrôler' })
  await store.page.getByRole('link', { name }).click()
  await expect(store.page).toHaveURL(new RegExp(`${fichePath}$`))
  await expect(store.page.getByRole('region', { name: 'Code d’invitation' })).toHaveCount(0) // affiché une seule fois
  const actions = store.page.getByRole('group', { name: 'Actions sur le dossier' })
  await expect(actions.getByRole('button')).toHaveText(['Valider', 'Refuser'])
  await expect(store.page.getByRole('table', { name: 'Pièces déclarées' })).toContainText(insurance)
  await capture(store.page, '25-controle-dossier')
  await actions.getByRole('button', { name: 'Refuser' }).click()
  await store.page.getByRole('button', { name: 'Confirmer le refus' }).click()
  await expect(store.page.getByLabel('Motif du refus')).toHaveAccessibleDescription('Le motif est obligatoire.')
  await capture(store.page, '26-refus-motif')
  await store.page.getByRole('button', { name: 'Annuler' }).click()

  const approved = store.page.waitForResponse((r) => r.url().endsWith('/onboarding/approve'))
  await actions.getByRole('button', { name: 'Valider' }).click()
  expect((await approved).status()).toBe(200)
  await expect(store.page.getByText('Validé', { exact: true })).toBeVisible()
  await capture(store.page, '27-dossier-valide')
  expect(storeProblems).toEqual([])
  await store.context.close()
})

test('E2E 12 — AC-55, AC-56, AC-38 : martin, ses rendez-vous et son profil sans aucun 403 ; la fiche de bernard répond 404', async ({ browser, baseURL, page }) => {
  // L'adresse de la fiche de bernard, lue par le magasin.
  const store = await newPage(browser, baseURL)
  await login(store.page, 'camille', '/artisans')
  const bernardHref = (await store.page.getByRole('link', { name: 'Cuisines Bernard' }).getAttribute('href')) ?? ''
  expect(bernardHref).toMatch(/^\/artisans\/\d+$/)
  await store.context.close()

  const problems = await watchProblems(page, baseURL ?? '')
  const refused: string[] = []
  const artisanCalls: string[] = []
  page.on('response', (r) => {
    const { pathname } = new URL(r.url())
    if (!pathname.startsWith('/api/')) return
    if (r.status() === 403) refused.push(`${r.request().method()} ${pathname}`)
    if (pathname === '/api/v1/artisans') artisanCalls.push(pathname)
  })

  // Espace intervenant : rendez-vous à venir, puis la liste générale saisie à la main : aucun appel à E6.
  const appointments = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/v1/interventions')
  await login(page, 'martin')
  await expect(page).toHaveURL(/\/my\/appointments$/)
  const query = new URL((await appointments).url()).searchParams
  expect(query.get('sort')).toBe('SCHEDULED_ASC')
  expect(query.get('dateFrom')).toBe(inDays(0))
  expect(await navEntries(page)).toEqual(['Mes rendez-vous', 'Mon planning', 'Mes disponibilités', 'Mon profil']) // disponibilités : spec 008 ; planning : spec 010
  await expect(page.getByRole('heading', { level: 1, name: 'Mes rendez-vous' })).toBeVisible()
  await expect(page.getByRole('columnheader')).toHaveText(['Rendez-vous', 'Référence', 'Client', 'Adresse', 'Statut'])
  await capture(page, '28-mes-rendez-vous')

  await page.getByRole('link', { name: 'Mon profil' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Mon profil' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Profil' })).toContainText('Atelier Martin')
  await expect(page.getByText('Validé', { exact: true })).toBeVisible()
  await capture(page, '29-mon-profil-valide')

  // URL saisie à la main : la fiche d'un autre intervenant → 404 de l'API, rien de ses données.
  const other = page.waitForResponse((r) => r.url().endsWith(`/api/v1${bernardHref}`))
  await page.goto(bernardHref)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  const notFound = await other
  expect(notFound.status()).toBe(404)
  const { detail, code } = (await notFound.json()) as { detail: string; code: string }
  expect(code).toBe('NOT_FOUND')
  await expect(page.getByRole('alert')).toHaveText(detail)
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(0)
  await expect(page.getByText('Cuisines Bernard')).toHaveCount(0)
  await expect(page.getByTestId('user-name')).toHaveText(ACCOUNTS.martin.name)

  // La liste générale, saisie à la main : elle s'affiche sans appeler E6 (plus de 403 en console).
  const list = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/v1/interventions')
  await page.goto('/interventions')
  await page.getByRole('button', { name: 'Se connecter' }).click()
  expect((await list).status()).toBe(200)
  await expect(page.getByRole('table')).toBeVisible()
  await expect(page.getByLabel('Artisan', { exact: true })).toHaveCount(0)

  expect(refused).toEqual([])
  expect(artisanCalls).toEqual([])
  // Seule trace admise : le 404 voulu ci-dessus ; aucune violation CSP, aucune exception, aucun 403.
  expect(problems.filter((problem) => !/Failed to load resource: .*status of 404/.test(problem))).toEqual([])
})
