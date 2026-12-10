import { QUOTE_STATUSES, type QuoteStatus } from '../../shared/api/types'
import { readPage } from '../../shared/ui/urlParams'
import type { QuoteListParams } from './types'

// Les paramètres d'URL viennent de l'utilisateur : liste blanche avant tout usage.
const isStatus = (value: string | null): value is QuoteStatus => QUOTE_STATUSES.some((status) => status === value)

export function readQuoteListParams(search: URLSearchParams): QuoteListParams {
  const status = search.get('status')
  return { status: isStatus(status) ? status : undefined, page: readPage(search.get('page')) }
}

export function writeQuoteListParams(params: QuoteListParams): URLSearchParams {
  const search = new URLSearchParams()
  if (params.status) search.set('status', params.status)
  if (params.page > 0) search.set('page', String(params.page))
  return search
}
