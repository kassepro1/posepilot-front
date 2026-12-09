import { ThemeProvider } from '@mui/material/styles'
import { QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import userEvent, { PointerEventsCheckLevel } from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { createQueryClient } from '../app/queryClient'
import { routes } from '../app/routes'
import { theme } from '../app/theme'

/** Rend l'application réelle (thème, routes, layout, QueryClient neuf) à l'adresse `path`. */
export function renderAt(path: string, { clickThroughDisabled = false } = {}) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  // MUI pose `pointer-events: none` sur un bouton désactivé. Pour les seuls tests AC-22, le clic part
  // quand même, pour prouver que `disabled` et la garde anti double soumission tiennent. Ailleurs, le
  // contrôle reste actif : un élément rendu inatteignable (superposition) fait échouer le test.
  const user = userEvent.setup(
    clickThroughDisabled ? { pointerEventsCheck: PointerEventsCheckLevel.Never } : {},
  )
  render(
    <ThemeProvider theme={theme}>
      <QueryClientProvider client={createQueryClient()}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </ThemeProvider>,
  )
  return { router, user }
}
