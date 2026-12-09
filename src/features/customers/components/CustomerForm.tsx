import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useId, useState, type SubmitEvent } from 'react'
import { ApiError } from '../../../shared/api/ApiError'
import type { Customer } from '../../../shared/api/types'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { useSaveCustomer } from '../api'
import type { CustomerInput } from '../types'
import { validateCustomer, type CustomerErrors } from '../validation'

const FIELDS = ['name', 'email', 'phone', 'address'] as const

interface Props {
  title: string
  /** Client à modifier (E15) ; absent : création (E13). */
  customer?: Customer
  /** Appelé avec le client enregistré, tel que renvoyé par l'API. */
  onSaved?: (customer: Customer) => void
  onCancel?: () => void
  /** `outlined` quand l'écran a déjà son action dominante (nouvelle intervention). */
  submitVariant?: 'contained' | 'outlined'
}

const toInput = (customer?: Customer): CustomerInput => ({
  name: customer?.name ?? '',
  email: customer?.email ?? '',
  phone: customer?.phone ?? '',
  address: customer?.address ?? '',
})

/** Validation locale pour l'ergonomie (formats de E13 et E15) ; l'API garde le dernier mot. */
export function CustomerForm({ title, customer, onSaved, onCancel, submitVariant = 'contained' }: Props) {
  const [form, setForm] = useState(() => toInput(customer))
  const [errors, setErrors] = useState<CustomerErrors>({})
  const save = useSaveCustomer(customer?.id)
  const uid = useId()
  const fieldId = (field: keyof CustomerInput) => `customer-${field}${uid}`
  const serverError = save.error instanceof ApiError ? save.error : undefined
  // EMAIL_ALREADY_USED vise le champ e-mail (contrat §3.3) : son detail s'affiche dessous, pas en bloc.
  const emailTaken = serverError?.code === 'EMAIL_ALREADY_USED'
  const fieldError = (field: keyof CustomerInput) =>
    errors[field] ?? serverError?.fieldError(field) ?? (field === 'email' && emailTaken ? serverError.detail : undefined)
  const fieldProps = (field: keyof CustomerInput) => ({
    id: fieldId(field),
    value: form[field],
    onChange: (event: { target: { value: string } }) => {
      setForm((current) => ({ ...current, [field]: event.target.value }))
      setErrors((current) => ({ ...current, [field]: undefined }))
    },
    error: Boolean(fieldError(field)),
    helperText: fieldError(field),
  })

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (save.isPending) return // anti double soumission : Entrée ou double-clic avant le rendu
    const found = validateCustomer(form)
    setErrors(found)
    const firstInvalid = FIELDS.find((field) => found[field])
    if (firstInvalid) {
      document.getElementById(fieldId(firstInvalid))?.focus()
      return
    }
    save.mutate(form, {
      onSuccess: (saved) => {
        if (!customer) setForm(toInput())
        onSaved?.(saved)
      },
    })
  }

  const titleId = `customer-form-title${uid}`
  return (
    <Box component="section" aria-labelledby={titleId}>
      <Typography variant="h2" id={titleId}>{title}</Typography>
      <Stack component="form" onSubmit={submit} noValidate spacing={2}>
        {save.isError && !emailTaken && <ErrorMessage error={save.error} />}
        <TextField {...fieldProps('name')} label="Nom" autoComplete="name" slotProps={{ htmlInput: { required: true, maxLength: 120 } }} />
        <TextField {...fieldProps('email')} label="E-mail" type="email" autoComplete="email" slotProps={{ htmlInput: { required: true, maxLength: 254 } }} />
        <TextField
          {...fieldProps('phone')}
          label="Téléphone"
          type="tel"
          autoComplete="tel"
          slotProps={{ htmlInput: { required: true, inputMode: 'tel', pattern: '0[1-9][0-9]{8}' } }}
        />
        <TextField {...fieldProps('address')} label="Adresse" autoComplete="street-address" slotProps={{ htmlInput: { required: true, maxLength: 255 } }} />
        <Stack direction="row" spacing={1}>
          <Button type="submit" variant={submitVariant} disabled={save.isPending}>
            {customer ? (save.isPending ? 'Enregistrement…' : 'Enregistrer') : save.isPending ? 'Ajout…' : 'Ajouter le client'}
          </Button>
          {onCancel && <Button onClick={onCancel}>Annuler</Button>}
        </Stack>
      </Stack>
    </Box>
  )
}
