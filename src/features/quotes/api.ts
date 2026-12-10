import { keepPreviousData, useIsMutating, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '../../shared/api/ApiError'
import { api } from '../../shared/api/client'
import type { Page } from '../../shared/api/types'
import type { InterventionDetail } from '../interventions/types'
import type { QuoteDetail, QuoteLineRequest, QuoteListParams, QuoteSummary } from './types'

const BASE = '/api/v1/quotes'
const path = (id: string) => `${BASE}/${encodeURIComponent(id)}`
/** Clé de features/interventions (pas d'import entre features) : un devis change le bloc « Devis » et `schedulable`. */
const INTERVENTIONS = ['interventions'] as const

export const quoteKeys = {
  all: ['quotes'] as const,
  list: (params: QuoteListParams) => [...quoteKeys.all, 'list', params] as const,
  detail: (id: string) => [...quoteKeys.all, 'detail', id] as const,
}

/** E25 : l'API cloisonne (un client ne reçoit que ses devis non brouillons) ; aucun identifiant envoyé. */
export function useQuotes(params: QuoteListParams) {
  const query = new URLSearchParams({ page: String(params.page) })
  if (params.status) query.set('status', params.status)
  return useQuery({
    queryKey: quoteKeys.list(params),
    queryFn: () => api.get<Page<QuoteSummary>>(`${BASE}?${query.toString()}`),
    placeholderData: keepPreviousData,
  })
}

/** E26 */
export function useQuote(id: string) {
  return useQuery({ queryKey: quoteKeys.detail(id), queryFn: () => api.get<QuoteDetail>(path(id)) })
}

/** E2, pour l'en-tête du formulaire de création (même clé que features/interventions : cache partagé). */
export function useQuotedIntervention(interventionId: string) {
  return useQuery({
    queryKey: [...INTERVENTIONS, 'detail', interventionId],
    queryFn: () => api.get<InterventionDetail>(`/api/v1/interventions/${encodeURIComponent(interventionId)}`),
  })
}

/** Relit E26 : « Recharger » après un STALE_VERSION, ou après un refus de décision (AC-61). */
export function useReloadQuote(id: string) {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: quoteKeys.detail(id) })
}

/** E27 : la réponse porte l'`id` du devis créé. Rien n'est gardé en cache hors de la réponse. */
export function useCreateQuote(interventionId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (lines: QuoteLineRequest[]) => api.post<QuoteDetail>(`/api/v1/interventions/${encodeURIComponent(interventionId)}/quotes`, { lines }),
    onSuccess: (quote) => {
      queryClient.setQueryData(quoteKeys.detail(String(quote.id)), quote)
      void queryClient.invalidateQueries({ queryKey: [...quoteKeys.all, 'list'] })
      void queryClient.invalidateQueries({ queryKey: INTERVENTIONS })
    },
  })
}

type Write = { step: 'update'; lines: QuoteLineRequest[]; version: number } | { step: 'send' | 'accept' | 'refuse'; version: number }

/**
 * E28 à E31. Le devis renvoyé (`200`) devient la donnée affichée, avec sa nouvelle `version` et les totaux
 * calculés par l'API ; listes et interventions sont à relire. Pas de mise à jour optimiste.
 */
export function useQuoteWrite(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: [...quoteKeys.detail(id), 'write'],
    mutationFn: ({ step, ...body }: Write) => (step === 'update' ? api.put<QuoteDetail>(path(id), body) : api.post<QuoteDetail>(`${path(id)}/${step}`, body)),
    onSuccess: (quote) => {
      queryClient.setQueryData(quoteKeys.detail(id), quote)
      void queryClient.invalidateQueries({ queryKey: [...quoteKeys.all, 'list'] })
      void queryClient.invalidateQueries({ queryKey: INTERVENTIONS })
    },
  })
}

/** Vrai tant qu'une écriture sur ce devis est en cours : toutes les actions sont désactivées. */
export const useQuoteBusy = (id: string) => useIsMutating({ mutationKey: quoteKeys.detail(id) }) > 0

/** Phrase fixe du `409 STALE_VERSION` (le `detail` n'est pas contractuel). */
export const STALE_QUOTE = 'Le devis a été modifié entre-temps.'

export const isStaleVersion = (error: unknown) => error instanceof ApiError && error.code === 'STALE_VERSION'
