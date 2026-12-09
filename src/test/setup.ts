import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// La bibliothèque OIDC est remplacée partout par un faux (src/test/oidc.ts) ; oidc.test.ts lit la vraie.
vi.mock('../shared/auth/oidc', () => import('./oidc'))

afterEach(() => {
  cleanup()
})
