import { ThemeProvider } from '@mui/material/styles'
import { QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import userEvent, { PointerEventsCheckLevel } from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { createQueryClient } from '../app/queryClient'
import { connectSession, routes } from '../app/routes'
import { theme } from '../app/theme'
import type { Me } from '../shared/api/types'
import { replyMe } from './api'
import { me as meByRole } from './fixtures'
import { fakeOidc } from './oidc'

interface Options {
  clickThroughDisabled?: boolean
  /** Réponse de E10 ; par défaut un collaborateur du magasin (`STORE`). */
  me?: Me
  /** Jeton d'accès de la session simulée ; `null` : aucune session. */
  session?: string | null
}

/**
 * Rend l'application réelle (thème, routes, layout, QueryClient neuf) à l'adresse `path`,
 * avec une session ouverte par défaut (jeton `test-token`, rôle `STORE`).
 */
export function renderAt(path: string, { clickThroughDisabled = false, me = meByRole.STORE, session = 'test-token' }: Options = {}) {
  if (session === null) fakeOidc.unloadUser()
  else fakeOidc.loadUser(session)
  replyMe(me)
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const queryClient = createQueryClient()
  connectSession(router, queryClient)
  // MUI pose `pointer-events: none` sur un bouton désactivé. Pour les seuls tests AC-22, le clic part
  // quand même, pour prouver que `disabled` et la garde anti double soumission tiennent. Ailleurs, le
  // contrôle reste actif : un élément rendu inatteignable (superposition) fait échouer le test.
  const user = userEvent.setup(
    clickThroughDisabled ? { pointerEventsCheck: PointerEventsCheckLevel.Never } : {},
  )
  render(
    <ThemeProvider theme={theme}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </ThemeProvider>,
  )
  return { router, user, queryClient }
}
