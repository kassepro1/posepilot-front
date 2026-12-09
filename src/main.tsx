import '@fontsource/plus-jakarta-sans/latin-400.css'
import '@fontsource/plus-jakarta-sans/latin-500.css'
import '@fontsource/plus-jakarta-sans/latin-600.css'
import { CacheProvider } from '@emotion/react'
import CssBaseline from '@mui/material/CssBaseline'
import { ThemeProvider } from '@mui/material/styles'
import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { createNonceCache } from './app/emotionCache'
import { createQueryClient } from './app/queryClient'
import { connectSession, routes } from './app/routes'
import { theme } from './app/theme'

const router = createBrowserRouter(routes)
const queryClient = createQueryClient()
// Fin de session (401, renouvellement refusé, déconnexion) : cache vidé, retour sur /login.
connectSession(router, queryClient)
const root = document.getElementById('root')
if (!root) throw new Error('#root introuvable dans index.html')

createRoot(root).render(
  <StrictMode>
    <CacheProvider value={createNonceCache()}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
        </QueryClientProvider>
      </ThemeProvider>
    </CacheProvider>
  </StrictMode>,
)
