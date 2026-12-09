import { INTERVENTION_STATUSES, type InterventionStatus } from '../../shared/api/types'
import type { InterventionListParams } from './types'

// Les paramètres d'URL viennent de l'utilisateur : liste blanche avant tout usage.
const isStatus = (value: string | null): value is InterventionStatus =>
  INTERVENTION_STATUSES.some((status) => status === value)
const POSITIVE_ID = /^[1-9]\d{0,17}$/
const PAGE = /^\d{1,9}$/
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
export const Q_MAX_LENGTH = 100

/** `YYYY-MM-DD` et date réelle : l'aller-retour par Date écarte `2026-02-31`. */
const isRealDate = (value: string | null): value is string =>
  value !== null && ISO_DATE.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value)

/** Texte de recherche sans les espaces des bords ; `undefined` s'il est vide ou trop long. */
export function normalizeQuery(value: string | null): string | undefined {
  const q = value?.trim()
  return q && q.length <= Q_MAX_LENGTH ? q : undefined
}

export function readListParams(search: URLSearchParams): InterventionListParams {
  const status = search.get('status')
  const artisanId = search.get('artisanId')
  const dateFrom = search.get('dateFrom')
  const dateTo = search.get('dateTo')
  const page = search.get('page')
  return {
    status: isStatus(status) ? status : undefined,
    artisanId: artisanId !== null && POSITIVE_ID.test(artisanId) ? artisanId : undefined,
    q: normalizeQuery(search.get('q')),
    dateFrom: isRealDate(dateFrom) ? dateFrom : undefined,
    dateTo: isRealDate(dateTo) ? dateTo : undefined,
    page: page !== null && PAGE.test(page) ? Number(page) : 0,
  }
}

/** URL de la liste : seuls les paramètres valides et non par défaut y figurent. */
export function writeListParams(params: InterventionListParams): URLSearchParams {
  const search = new URLSearchParams()
  if (params.status) search.set('status', params.status)
  if (params.artisanId) search.set('artisanId', params.artisanId)
  if (params.q) search.set('q', params.q)
  if (params.dateFrom) search.set('dateFrom', params.dateFrom)
  if (params.dateTo) search.set('dateTo', params.dateTo)
  if (params.page > 0) search.set('page', String(params.page))
  return search
}
