import { Navigate, type RouteObject } from 'react-router'
import { ArtisansPage } from '../features/artisans/pages/ArtisansPage'
import { InterventionDetailPage } from '../features/interventions/pages/InterventionDetailPage'
import { InterventionListPage } from '../features/interventions/pages/InterventionListPage'
import { Layout } from './Layout'
import { NotFoundPage } from './NotFoundPage'

// React Router 8, mode data (createBrowserRouter en prod, createMemoryRouter en test).
export const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, element: <Navigate to="/interventions" replace /> },
      { path: 'interventions', Component: InterventionListPage },
      { path: 'interventions/:id', Component: InterventionDetailPage },
      { path: 'artisans', Component: ArtisansPage },
      { path: '*', Component: NotFoundPage },
    ],
  },
]
