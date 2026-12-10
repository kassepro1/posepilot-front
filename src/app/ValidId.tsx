import type { ReactNode } from 'react'
import { useParams } from 'react-router'
import { POSITIVE_ID } from '../shared/ui/urlParams'
import { NotFoundPage } from './NotFoundPage'

/** `:id` numérique passé par la liste blanche avant que l'écran ne le lise : invalide, « Page introuvable » sans appel. */
export function ValidId({ children }: { children: ReactNode }) {
  const { id = '' } = useParams()
  return POSITIVE_ID.test(id) ? children : <NotFoundPage />
}
