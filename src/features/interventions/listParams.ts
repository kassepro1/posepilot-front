import { INTERVENTION_STATUSES, type InterventionStatus } from '../../shared/api/types'
import { normalizeQuery, POSITIVE_ID, readPage } from '../../shared/ui/urlParams'
import type { InterventionListParams } from './types'

// Les paramètres d'URL viennent de l'utilisateur : liste blanche avant tout usage.
const isStatus = (value: string | null): value is InterventionStatus =>
  INTERVENTION_STATUSES.some((status) => status === value)
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

/** `YYYY-MM-DD` et date réelle : l'aller-retour par Date écarte `2026-02-31`. */
const isRealDate = (value: string | null): value is string =>
  value !== null && ISO_DATE.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value)

export function readListParams(search: URLSearchParams): InterventionListParams {
  const status = search.get('status')
  const artisanId = search.get('artisanId')
  const customerId = search.get('customerId')
  const dateFrom = search.get('dateFrom')
  const dateTo = search.get('dateTo')
  return {
    status: isStatus(status) ? status : undefined,
    artisanId: artisanId !== null && POSITIVE_ID.test(artisanId) ? artisanId : undefined,
    customerId: customerId !== null && POSITIVE_ID.test(customerId) ? customerId : undefined,
    q: normalizeQuery(search.get('q')),
    dateFrom: isRealDate(dateFrom) ? dateFrom : undefined,
    dateTo: isRealDate(dateTo) ? dateTo : undefined,
    page: readPage(search.get('page')),
  }
}

/** URL de la liste : seuls les paramètres valides et non par défaut y figurent. */
export function writeListParams(params: InterventionListParams): URLSearchParams {
  const search = new URLSearchParams()
  if (params.status) search.set('status', params.status)
  if (params.artisanId) search.set('artisanId', params.artisanId)
  if (params.customerId) search.set('customerId', params.customerId)
  if (params.q) search.set('q', params.q)
  if (params.dateFrom) search.set('dateFrom', params.dateFrom)
  if (params.dateTo) search.set('dateTo', params.dateTo)
  if (params.page > 0) search.set('page', String(params.page))
  return search
}
