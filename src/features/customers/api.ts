import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../shared/api/client'
import { customerKeys } from '../../shared/api/customers'
import type { Customer } from '../../shared/api/types'
import type { CustomerInput } from './types'

export { useCustomer, useCustomers } from '../../shared/api/customers'

/**
 * E13 (création) ou E15 (modification de `id`). Après succès, les clients et les interventions (qui
 * portent `customerName`) sont rechargés ; pas de mise à jour optimiste.
 */
export function useSaveCustomer(id?: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (customer: CustomerInput) =>
      id === undefined ? api.post<Customer>('/api/v1/customers', customer) : api.put<Customer>(`/api/v1/customers/${String(id)}`, customer),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: customerKeys.all }),
        queryClient.invalidateQueries({ queryKey: ['interventions'] }), // clé de features/interventions (pas d'import entre features)
      ])
    },
  })
}
