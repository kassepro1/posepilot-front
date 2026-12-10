import { TRADES, type Trade } from '../../shared/api/types'
import { isRealDate } from '../../shared/ui/urlParams'
import type { PlanningParams } from './types'

// Les paramètres d'URL viennent de l'utilisateur : liste blanche avant tout usage (AGENTS.md §4 bis).

const isTrade = (value: string | null): value is Trade => TRADES.some((trade) => trade === value)
/** Un lundi (contrat §3.7) ; l'API vérifie aussi les bornes (± 1 an) et répond `400` au-delà. */
const isMonday = (value: string | null): value is string => isRealDate(value) && new Date(`${value}T00:00:00Z`).getUTCDay() === 1

export function readPlanningParams(search: URLSearchParams): PlanningParams {
  const weekStart = search.get('weekStart')
  const trade = search.get('trade')
  return { weekStart: isMonday(weekStart) ? weekStart : undefined, trade: isTrade(trade) ? trade : undefined }
}

export function writePlanningParams(params: PlanningParams): URLSearchParams {
  const search = new URLSearchParams()
  if (params.weekStart) search.set('weekStart', params.weekStart)
  if (params.trade) search.set('trade', params.trade)
  return search
}

/** Lundi `weeks` semaines plus tard (ou plus tôt) : manipulation du paramètre, comme `page ± 1` (plan §2). En UTC : pas d'heure d'été. */
export function shiftWeek(weekStart: string, weeks: number): string {
  const date = new Date(`${weekStart}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + 7 * weeks)
  return date.toISOString().slice(0, 10)
}
