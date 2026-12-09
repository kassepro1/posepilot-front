import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import { useState } from 'react'
import { useCustomers } from '../api/customers'
import type { Customer } from '../api/types'
import { normalizeQuery, Q_MAX_LENGTH } from './urlParams'
import { useDebouncedValue } from './useDebouncedValue'

interface Props {
  /** Identifiant du `<select>` (focus sur erreur). */
  id: string
  value: Customer | null
  onChange: (customer: Customer | null) => void
  /** Message sous la liste : erreur locale ou de l'API. */
  error?: string
}

const optionLabel = (customer: Customer) => (customer.email ? `${customer.name} · ${customer.email}` : customer.name)

/**
 * Choix d'un client : recherche temporisée (E12, 300 ms de calme) puis liste déroulante native des
 * résultats. Le client choisi reste dans la liste même quand une recherche l'écarte.
 */
export function CustomerPicker({ id, value, onChange, error }: Props) {
  const [text, setText] = useState('')
  const q = normalizeQuery(useDebouncedValue(text, 300))
  const customers = useCustomers(q, 0)
  const found = customers.data?.content ?? []
  const options = value && !found.some((customer) => customer.id === value.id) ? [value, ...found] : found
  const more = customers.data && customers.data.totalElements > found.length
    ? `${String(found.length)} premiers sur ${String(customers.data.totalElements)} : précisez la recherche.`
    : undefined

  return (
    <Stack spacing={2}>
      <TextField
        id={`${id}-search`}
        label="Rechercher un client"
        type="search"
        placeholder="Nom ou e-mail"
        value={text}
        onChange={(e) => { setText(e.target.value) }}
        slotProps={{ htmlInput: { maxLength: Q_MAX_LENGTH } }}
      />
      <TextField
        id={id}
        select
        label="Client"
        value={value ? String(value.id) : ''}
        onChange={(e) => { onChange(options.find((customer) => String(customer.id) === e.target.value) ?? null) }}
        error={Boolean(error)}
        helperText={error ?? more ?? (customers.isError ? 'La recherche de clients a échoué.' : undefined)}
        slotProps={{ htmlInput: { required: true } }}
      >
        <option value="">{customers.isPending ? 'Chargement des clients…' : 'Choisir un client'}</option>
        {options.map((customer) => (
          <option key={customer.id} value={customer.id}>
            {optionLabel(customer)}
          </option>
        ))}
      </TextField>
    </Stack>
  )
}
