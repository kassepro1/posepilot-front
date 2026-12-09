import { INTERVENTION_STATUSES, type InterventionStatus } from '../../shared/api/types'
import type { InterventionListParams } from './types'

// Les paramètres d'URL viennent de l'utilisateur : liste blanche avant tout usage.
const isStatus = (value: string | null): value is InterventionStatus =>
  INTERVENTION_STATUSES.some((status) => status === value)
const POSITIVE_ID = /^[1-9]\d{0,17}$/
const PAGE = /^\d{1,9}$/

export function readListParams(search: URLSearchParams): InterventionListParams {
  const status = search.get('status')
  const artisanId = search.get('artisanId')
  const page = search.get('page')
  return {
    status: isStatus(status) ? status : undefined,
    artisanId: artisanId !== null && POSITIVE_ID.test(artisanId) ? artisanId : undefined,
    page: page !== null && PAGE.test(page) ? Number(page) : 0,
  }
}

/** URL de la liste : seuls les paramètres valides et non par défaut y figurent. */
export function writeListParams(params: InterventionListParams): URLSearchParams {
  const search = new URLSearchParams()
  if (params.status) search.set('status', params.status)
  if (params.artisanId) search.set('artisanId', params.artisanId)
  if (params.page > 0) search.set('page', String(params.page))
  return search
}
