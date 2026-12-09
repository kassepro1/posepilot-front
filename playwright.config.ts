import { defineConfig, devices } from '@playwright/test'

// Suite E2E (spec 004, T19) contre la vraie pile `docker compose` de ../posepilot-api (front sur :3000,
// Keycloak sur :8081). Un seul worker : la limitation de débit de nginx est partagée par tous les tests
// (même adresse IP), et le test du 429 sature volontairement la zone d'écriture.
export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.e2e.ts', // jamais *.test.ts ni *.spec.ts : Vitest ne doit pas les ramasser
  workers: 1,
  fullyParallel: false,
  retries: 0,
  timeout: 60_000,
  forbidOnly: Boolean(process.env.CI),
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  outputDir: 'test-results',
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3000',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    locale: 'fr-FR',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})
