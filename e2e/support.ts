import { expect, type APIRequestContext, type Page } from '@playwright/test'

// Outils de la suite E2E. Les mots de passe viennent de l'environnement (../posepilot-api/.env.example,
// chargé par le script qui lance la suite) : aucun secret dans le dépôt.

export const KEYCLOAK = process.env.E2E_KEYCLOAK_URL ?? 'http://localhost:8081'

function env(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`${name} absent : lancer la suite avec les variables de ../posepilot-api/.env.example`)
  return value
}

/** Comptes de démonstration du realm (plan API 004 §3). Jamais de mot de passe faux : Keycloak bloque après 2 échecs rapides. */
export const ACCOUNTS = {
  admin: { name: 'Alice Admin', role: 'Administrateur', sub: '00000000-0000-4000-8000-000000000001' },
  camille: { name: 'Camille Dupont', role: 'Magasin', sub: '00000000-0000-4000-8000-000000000002' },
  martin: { name: 'Paul Martin', role: 'Intervenant', sub: '00000000-0000-4000-8000-000000000003' },
  bernard: { name: 'Luc Bernard', role: 'Intervenant', sub: '00000000-0000-4000-8000-000000000004' },
  durand: { name: 'Claire Durand', role: 'Client', sub: '00000000-0000-4000-8000-000000000005' },
  lambert: { name: 'Marc Lambert', role: 'Client', sub: '00000000-0000-4000-8000-000000000006' },
  nouveau: { name: 'Nina Nouveau', role: 'Intervenant', sub: '00000000-0000-4000-8000-000000000007' },
} as const
export type Username = keyof typeof ACCOUNTS

/** Connexion réelle : /login → « Se connecter » → formulaire Keycloak → retour sur l'application. */
export async function login(page: Page, username: Username, path = '/') {
  await page.goto(path)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await page.waitForURL(`${KEYCLOAK}/**`)
  await page.locator('#username').fill(username)
  await page.locator('#password').fill(env('POSEPILOT_DEMO_PASSWORD'))
  await page.locator('#kc-login').click()
  await page.waitForURL((url) => url.origin !== KEYCLOAK && !url.pathname.startsWith('/auth/callback'))
  await expect(page.getByTestId('user-name')).toHaveText(ACCOUNTS[username].name)
}

/** Entrées de la navigation principale, dans l'ordre. */
export const navEntries = (page: Page) => page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link').allTextContents()

/** Ferme toutes les sessions Keycloak d'un compte (API d'administration, compte d'amorçage du realm master). */
export async function revokeSessions(request: APIRequestContext, username: Username) {
  const token = await request.post(`${KEYCLOAK}/realms/master/protocol/openid-connect/token`, {
    form: { grant_type: 'password', client_id: 'admin-cli', username: env('KC_BOOTSTRAP_ADMIN_USERNAME'), password: env('KC_BOOTSTRAP_ADMIN_PASSWORD') },
  })
  expect(token.ok()).toBe(true)
  const { access_token } = (await token.json()) as { access_token: string }
  const logout = await request.post(`${KEYCLOAK}/admin/realms/posepilot/users/${ACCOUNTS[username].sub}/logout`, {
    headers: { Authorization: `Bearer ${access_token}` },
  })
  expect(logout.status()).toBe(204)
}

/**
 * Relève, sur les pages de l'application seulement, les erreurs de console, les exceptions et les
 * violations de CSP (événement `securitypolicyviolation`, posé avant tout script de la page).
 */
export async function watchProblems(page: Page, appOrigin: string) {
  const problems: string[] = []
  await page.addInitScript((origin) => {
    if (location.origin !== origin) return
    document.addEventListener('securitypolicyviolation', (event) => {
      console.error(`CSP: ${event.violatedDirective} ${event.blockedURI}`)
    })
  }, appOrigin)
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type()) && page.url().startsWith(appOrigin)) problems.push(`${message.type()}: ${message.text()}`)
  })
  page.on('pageerror', (error) => { if (page.url().startsWith(appOrigin)) problems.push(`exception: ${error.message}`) })
  return problems
}

/** Date locale `YYYY-MM-DD` dans `days` jours. */
export function inDays(days: number) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return `${String(date.getFullYear())}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

/**
 * Décalage du premier jour ouvré (lundi à vendredi) à `days` jours ou après. Spec 008 : hors de la semaine type
 * (lundi à vendredi par défaut, contrat §5.5), un créneau n'est plus proposé ; un E2E qui planifie choisit un jour ouvré.
 */
export function weekdayFrom(days: number): number {
  for (let offset = days; ; offset++) {
    const day = new Date()
    day.setDate(day.getDate() + offset)
    if (day.getDay() !== 0 && day.getDay() !== 6) return offset
  }
}

/**
 * `E2E_CAPTURES=1` : relevé visuel pour docs/captures/. Les captures ne montrent que la graine de démonstration :
 * chaque fichier se joue seul sur une pile neuve, et une saisie captée prend un nom de démo lisible (`CAPTURES`)
 * au lieu de son horodatage (l'unicité suffit d'une pile neuve).
 */
export const CAPTURES = process.env.E2E_CAPTURES === '1'

/** Capture d'écran pour docs/captures/, seulement si `E2E_CAPTURES=1`. */
export async function capture(page: Page, name: string) {
  if (CAPTURES) await page.screenshot({ path: `docs/captures/${name}.png`, fullPage: true, animations: 'disabled' }) // transitions MUI achevées (badge qui change de ton)
}

/**
 * SIRET valide (clé de Luhn du contrat §6.6) et propre à chaque exécution : l'API refuse un SIRET déjà
 * porté (`409 SIRET_ALREADY_USED`). Calcul indépendant de celui du front, qui est sous test.
 */
export function uniqueSiret(): string {
  const base = String(Date.now() % 10 ** 13).padStart(13, '0')
  const sum = (digits: string) => {
    let total = 0
    for (let index = 0; index < digits.length; index++) {
      const digit = Number(digits[digits.length - 1 - index]) * (index % 2 === 1 ? 2 : 1)
      total += digit > 9 ? digit - 9 : digit
    }
    return total
  }
  const check = (10 - (sum(`${base}0`) % 10)) % 10
  return `${base}${String(check)}`
}

/**
 * Spec 007 (D17) : depuis le détail d'une intervention, en magasin, obtient un devis accepté — création d'un
 * brouillon d'une ligne, envoi, accord du client enregistré par le magasin (D18) — puis revient au détail.
 * Ne fait rien si l'API dit déjà l'intervention planifiable (« Planifier » proposé).
 */
export async function acceptQuoteAsStore(page: Page) {
  // Le détail d'abord : juste après le clic dans la liste, le titre est encore « Interventions » (leçon L22).
  await expect(page.getByRole('region', { name: 'Devis' })).toBeVisible()
  const reference = (await page.getByRole('heading', { level: 1 }).innerText()).trim()
  expect(reference).toMatch(/^INT-\d{4}-\d{4,}$/)
  if (await page.getByRole('button', { name: 'Planifier' }).count() > 0) return
  await page.getByRole('link', { name: 'Créer un devis' }).click()
  await page.getByLabel('Désignation, ligne 1').fill('Pose')
  await page.getByLabel('Quantité, ligne 1').fill('1')
  await page.getByLabel('Prix unitaire HT (€), ligne 1').fill('1200')
  await page.getByRole('button', { name: 'Créer le brouillon' }).click()
  await expect(page).toHaveURL(/\/quotes\/\d+$/)
  await page.getByRole('button', { name: 'Envoyer au client' }).click()
  await page.getByRole('button', { name: 'Accepter le devis' }).click()
  await page.getByRole('button', { name: 'Confirmer' }).click()
  await expect(page.getByText('Accepté', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: reference, exact: true }).click()
  await expect(page.getByRole('button', { name: 'Planifier' })).toBeVisible()
}
