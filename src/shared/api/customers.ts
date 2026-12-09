import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api } from './client'
import type { Customer, Page } from './types'

// E12 et E14 servent à deux features (clients ; création et liste des interventions) : ils vivent ici.
export const customerKeys = {
  all: ['customers'] as const,
  list: (q: string | undefined, page: number) => [...customerKeys.all, 'list', q ?? '', page] as const,
  detail: (id: string) => [...customerKeys.all, 'detail', id] as const,
}

/** E12 : recherche `q` (déjà validée) et page. */
export function useCustomers(q: string | undefined, page: number) {
  const query = new URLSearchParams({ page: String(page) })
  if (q) query.set('q', q)
  return useQuery({
    queryKey: customerKeys.list(q, page),
    queryFn: () => api.get<Page<Customer>>(`/api/v1/customers?${query.toString()}`),
    placeholderData: keepPreviousData,
  })
}

/** E14 */
export function useCustomer(id: string) {
  return useQuery({
    queryKey: customerKeys.detail(id),
    queryFn: () => api.get<Customer>(`/api/v1/customers/${encodeURIComponent(id)}`),
  })
}
