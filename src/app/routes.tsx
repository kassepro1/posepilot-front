import type { QueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { redirect, replace, type LoaderFunctionArgs, type RouteObject, type createBrowserRouter } from 'react-router'
import { ArtisanDetailPage } from '../features/artisans/pages/ArtisanDetailPage'
import { ArtisansPage } from '../features/artisans/pages/ArtisansPage'
import { MyProfilePage } from '../features/artisans/pages/MyProfilePage'
import { LoginPage } from '../features/auth/pages/LoginPage'
import { AvailabilityPage } from '../features/availability/pages/AvailabilityPage'
import { MyAvailabilityPage } from '../features/availability/pages/MyAvailabilityPage'
import { CustomerForm } from '../features/customers/components/CustomerForm'
import { CustomerDetailPage } from '../features/customers/pages/CustomerDetailPage'
import { CustomersPage } from '../features/customers/pages/CustomersPage'
import { DashboardPage } from '../features/dashboard/pages/DashboardPage'
import { CustomerInterventions } from '../features/interventions/components/CustomerInterventions'
import { InterventionDetailPage } from '../features/interventions/pages/InterventionDetailPage'
import { InterventionListPage } from '../features/interventions/pages/InterventionListPage'
import { NewInterventionPage } from '../features/interventions/pages/NewInterventionPage'
import { NotificationsPage } from '../features/notifications/pages/NotificationsPage'
import { PlanningPage } from '../features/planning/pages/PlanningPage'
import { NewQuotePage } from '../features/quotes/pages/NewQuotePage'
import { QuoteDetailPage } from '../features/quotes/pages/QuoteDetailPage'
import { QuotesPage } from '../features/quotes/pages/QuotesPage'
import { completeLogin, logout, onSessionEnd } from '../shared/auth/session'
import { Loading } from '../shared/ui/Loading'
import { HomePage, Layout } from './Layout'
import { NotFoundPage } from './NotFoundPage'
import { RootErrorPage } from './RootErrorPage'
import { ValidId } from './ValidId'

/**
 * Retour de Keycloak. Dans un loader : exécuté une seule fois, même sous StrictMode (plan 004 §8).
 * `replace` : `/auth/callback?code=…` ne reste pas dans l'historique.
 */
async function completeLoginLoader({ request }: LoaderFunctionArgs) {
  try {
    return replace(await completeLogin(request.url))
  } catch {
    return replace('/login?error=1') // jamais error_description : texte non maîtrisé
  }
}

async function logoutLoader() {
  await logout().catch(() => undefined) // Keycloak injoignable : la session locale est déjà fermée
  return redirect('/login')
}

/** Écran à identifiant numérique (`:id`) : passé par la liste blanche avant tout appel (ValidId). */
const withId = (page: ReactNode) => <ValidId>{page}</ValidId>

// React Router 8, mode data (createBrowserRouter en prod, createMemoryRouter en test).
export const routes: RouteObject[] = [
  { path: '/login', Component: LoginPage },
  // Routes à loader : un état d'attente pendant le premier chargement (sinon avertissement du routeur).
  { path: '/auth/callback', loader: completeLoginLoader, hydrateFallbackElement: <Loading>Connexion en cours…</Loading> },
  { path: '/logout', loader: logoutLoader, hydrateFallbackElement: <Loading>Déconnexion…</Loading> },
  {
    path: '/',
    Component: Layout, // garde : sans session, /login (voir Layout)
    errorElement: <RootErrorPage />, // erreur de rendu : message générique, jamais la pile
    children: [
      { index: true, Component: HomePage },
      { path: 'interventions', Component: InterventionListPage },
      // Spec 005 : l'application assemble les features (création d'un client sur place, interventions d'un client).
      {
        path: 'interventions/new',
        element: <NewInterventionPage newCustomerForm={(onCreated) => <CustomerForm title="Nouveau client" submitVariant="outlined" onSaved={onCreated} />} />,
      },
      { path: 'interventions/:id', element: withId(<InterventionDetailPage />) },
      { path: 'my/interventions', element: <InterventionListPage space="customer" /> }, // espace client
      // Espace intervenant (spec 006).
      { path: 'my/appointments', element: <InterventionListPage space="artisan" /> },
      { path: 'my/profile', Component: MyProfilePage },
      { path: 'my/availability', Component: MyAvailabilityPage }, // spec 008
      { path: 'customers', Component: CustomersPage },
      { path: 'customers/:id', element: withId(<CustomerDetailPage interventions={(customer) => <CustomerInterventions customerId={customer.id} />} />) },
      { path: 'artisans', Component: ArtisansPage },
      { path: 'artisans/:id', element: withId(<ArtisanDetailPage />) },
      { path: 'artisans/:id/availability', element: withId(<AvailabilityPage />) }, // spec 008
      // Devis (spec 007) : la liste du magasin, celle du client, le détail commun, la création depuis une intervention.
      { path: 'quotes', Component: QuotesPage },
      { path: 'my/quotes', element: <QuotesPage mine /> },
      { path: 'quotes/:id', element: withId(<QuoteDetailPage />) },
      { path: 'interventions/:id/quotes/new', element: withId(<NewQuotePage />) },
      { path: 'notifications', Component: NotificationsPage }, // spec 009, tout utilisateur connecté
      // Spec 010 : tableau de bord et planning du magasin ; planning de l'intervenant (sa ligne, l'API cloisonne).
      { path: 'dashboard', Component: DashboardPage },
      { path: 'planning', Component: PlanningPage },
      { path: 'my/planning', element: <PlanningPage mine /> },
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
