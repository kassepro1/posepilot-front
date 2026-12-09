import type { QueryClient } from '@tanstack/react-query'
import { redirect, type LoaderFunctionArgs, type RouteObject, type createBrowserRouter } from 'react-router'
import { ArtisansPage } from '../features/artisans/pages/ArtisansPage'
import { LoginPage } from '../features/auth/pages/LoginPage'
import { InterventionDetailPage } from '../features/interventions/pages/InterventionDetailPage'
import { InterventionListPage } from '../features/interventions/pages/InterventionListPage'
import { completeLogin, logout, onSessionEnd } from '../shared/auth/session'
import { Loading } from '../shared/ui/Loading'
import { HomePage, Layout } from './Layout'
import { NotFoundPage } from './NotFoundPage'

/** Retour de Keycloak. Dans un loader : exécuté une seule fois, même sous StrictMode (plan 004 §8). */
async function completeLoginLoader({ request }: LoaderFunctionArgs) {
  try {
    return redirect(await completeLogin(request.url))
  } catch {
    return redirect('/login?error=1') // jamais error_description : texte non maîtrisé
  }
}

async function logoutLoader() {
  await logout().catch(() => undefined) // Keycloak injoignable : la session locale est déjà fermée
  return redirect('/login')
}

// React Router 8, mode data (createBrowserRouter en prod, createMemoryRouter en test).
export const routes: RouteObject[] = [
  { path: '/login', Component: LoginPage },
  // Routes à loader : un état d'attente pendant le premier chargement (sinon avertissement du routeur).
  { path: '/auth/callback', loader: completeLoginLoader, hydrateFallbackElement: <Loading>Connexion en cours…</Loading> },
  { path: '/logout', loader: logoutLoader, hydrateFallbackElement: <Loading>Déconnexion…</Loading> },
  {
    path: '/',
    Component: Layout, // garde : sans session, /login (voir Layout)
    children: [
      { index: true, Component: HomePage },
      { path: 'interventions', Component: InterventionListPage },
      { path: 'interventions/:id', Component: InterventionDetailPage },
      { path: 'artisans', Component: ArtisansPage },
      { path: '*', Component: NotFoundPage },
    ],
  },
]

/** Fin de session : cache vidé ; perdue (`401`, renouvellement en échec) : retour sur /login, rien n'est rejoué. */
export function connectSession(router: Pick<ReturnType<typeof createBrowserRouter>, 'navigate'>, queryClient: QueryClient) {
  onSessionEnd({
    clearData: () => { queryClient.clear() },
    toLogin: () => { void router.navigate('/login?expired=1', { replace: true }) },
  })
}
