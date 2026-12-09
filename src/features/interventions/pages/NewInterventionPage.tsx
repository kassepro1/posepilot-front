import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState, type ReactNode, type SubmitEvent } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router'
import { ApiError } from '../../../shared/api/ApiError'
import { TRADES, type Customer, type Trade } from '../../../shared/api/types'
import { CustomerPicker } from '../../../shared/ui/CustomerPicker'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { TRADE_LABELS } from '../../../shared/ui/labels'
import { PageHeader } from '../../../shared/ui/PageHeader'
import { useCreateIntervention } from '../api'
import { validateNewIntervention, type NewInterventionErrors, type NewInterventionInput } from '../validation'

const FIELD_IDS: Record<keyof NewInterventionInput, string> = {
  customerId: 'intervention-customer',
  address: 'intervention-address',
  trade: 'intervention-trade',
}

interface Props {
  /** Formulaire « Nouveau client », fourni par l'application (une feature n'importe pas une autre). */
  newCustomerForm: (onCreated: (customer: Customer) => void) => ReactNode
}

/** E11 : client (cherché ou créé sur place), adresse du chantier, métier ; puis le détail de l'intervention créée. */
export function NewInterventionPage({ newCustomerForm }: Props) {
  const navigate = useNavigate()
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [address, setAddress] = useState('')
  const [trade, setTrade] = useState<Trade | ''>('')
  const [errors, setErrors] = useState<NewInterventionErrors>({})
  const [creatingCustomer, setCreatingCustomer] = useState(false)
  const create = useCreateIntervention()
  const serverError = create.error instanceof ApiError ? create.error : undefined
  const fieldError = (field: keyof NewInterventionInput) => errors[field] ?? serverError?.fieldError(field)
  const errorProps = (field: keyof NewInterventionInput) => ({ id: FIELD_IDS[field], error: Boolean(fieldError(field)), helperText: fieldError(field) })
  const clear = (field: keyof NewInterventionInput) => { setErrors((current) => ({ ...current, [field]: undefined })) }

  /** Choisir un client préremplit l'adresse du chantier avec la sienne (ergonomie : elle reste modifiable). */
  const choose = (chosen: Customer | null) => {
    setCustomer(chosen)
    clear('customerId')
    if (chosen?.address) {
      setAddress(chosen.address)
      clear('address')
    }
  }

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (create.isPending) return // anti double soumission : Entrée ou double-clic avant le rendu
    const input: NewInterventionInput = { customerId: customer?.id ?? null, address, trade }
    const found = validateNewIntervention(input)
    setErrors(found)
    const firstInvalid = (Object.keys(FIELD_IDS) as (keyof NewInterventionInput)[]).find((field) => found[field])
    if (firstInvalid || input.customerId === null || input.trade === '') {
      if (firstInvalid) document.getElementById(FIELD_IDS[firstInvalid])?.focus()
      return
    }
    create.mutate(
      { customerId: input.customerId, address: input.address, trade: input.trade },
      { onSuccess: (created) => { void navigate(`/interventions/${String(created.id)}`) } },
    )
  }

  return (
    <>
      <title>Nouvelle intervention · PosePilot</title>
      <Link component={RouterLink} to="/interventions" variant="body2" underline="hover" sx={{ display: 'inline-block', mb: 1.5 }}>
        ← Interventions
      </Link>
      <PageHeader title="Nouvelle intervention" />
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 480px) 300px' }, gap: { xs: 4, md: 8 }, alignItems: 'start' }}>
        <Stack component="form" onSubmit={submit} noValidate spacing={2.5} aria-label="Nouvelle intervention">
          {create.isError && <ErrorMessage error={create.error} />}
          <CustomerPicker id={FIELD_IDS.customerId} value={customer} onChange={choose} error={fieldError('customerId')} />
          <TextField
            {...errorProps('address')}
            label="Adresse du chantier"
            autoComplete="street-address"
            value={address}
            onChange={(e) => { setAddress(e.target.value); clear('address') }}
            slotProps={{ htmlInput: { required: true, maxLength: 255 } }}
          />
          <TextField
            {...errorProps('trade')}
            select
            label="Métier"
            value={trade}
            onChange={(e) => { setTrade(e.target.value as Trade | ''); clear('trade') }}
            slotProps={{ htmlInput: { required: true } }}
          >
            <option value="">Choisir un métier</option>
            {TRADES.map((value) => (
              <option key={value} value={value}>
                {TRADE_LABELS[value]}
              </option>
            ))}
          </TextField>
          <div>
            <Button type="submit" variant="contained" disabled={create.isPending}>
              {create.isPending ? 'Création…' : 'Créer l’intervention'}
            </Button>
          </div>
        </Stack>
        <Box component="aside" aria-label="Client absent de la liste">
          {creatingCustomer ? (
            newCustomerForm((created) => { setCreatingCustomer(false); choose(created) })
          ) : (
            <Stack spacing={1.5} sx={{ alignItems: 'flex-start' }}>
              <Typography variant="body2" color="text.secondary">Le client n’est pas dans la liste ?</Typography>
              <Button variant="outlined" onClick={() => { setCreatingCustomer(true) }}>Nouveau client</Button>
            </Stack>
          )}
        </Box>
      </Box>
    </>
  )
}
