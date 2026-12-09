import { normalizeQuery, readPage } from '../../shared/ui/urlParams'
import type { CustomerListParams } from './types'

// Les paramètres d'URL viennent de l'utilisateur : liste blanche avant tout usage.
export function readCustomerListParams(search: URLSearchParams): CustomerListParams {
  return { q: normalizeQuery(search.get('q')), page: readPage(search.get('page')) }
}

export function writeCustomerListParams(params: CustomerListParams): URLSearchParams {
  const search = new URLSearchParams()
  if (params.q) search.set('q', params.q)
  if (params.page > 0) search.set('page', String(params.page))
  return search
}
