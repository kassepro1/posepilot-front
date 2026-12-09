import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState, type SubmitEvent } from 'react'
import { ApiError } from '../../../shared/api/ApiError'
import { TRADES } from '../../../shared/api/types'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { TRADE_LABELS } from '../../../shared/ui/labels'
import { useCreateArtisan } from '../api'
import type { NewArtisan } from '../types'
import { validateArtisan, type ArtisanErrors } from '../validation'

const EMPTY: NewArtisan = { name: '', trade: '', phone: '' }
const FIELD_IDS: Record<keyof NewArtisan, string> = { name: 'artisan-name', trade: 'artisan-trade', phone: 'artisan-phone' }

/** Validation locale pour l'ergonomie (formats de E7) ; l'API garde le dernier mot. */
export function ArtisanForm() {
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState<ArtisanErrors>({})
  const create = useCreateArtisan()
  const fieldError = (field: keyof NewArtisan) =>
    errors[field] ?? (create.error instanceof ApiError ? create.error.fieldError(field) : undefined)
  const set = (field: keyof NewArtisan) => (event: { target: { value: string } }) => {
    setForm((current) => ({ ...current, [field]: event.target.value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }
  const errorProps = (field: keyof NewArtisan) => ({ id: FIELD_IDS[field], error: Boolean(fieldError(field)), helperText: fieldError(field) })

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (create.isPending) return // anti double soumission : Entrée ou double-clic avant le rendu
    const found = validateArtisan(form)
    setErrors(found)
    const firstInvalid = (Object.keys(FIELD_IDS) as (keyof NewArtisan)[]).find((field) => found[field])
    if (firstInvalid) {
      document.getElementById(FIELD_IDS[firstInvalid])?.focus()
      return
    }
    create.mutate(form, { onSuccess: () => { setForm(EMPTY) } })
  }

  return (
    <Box component="section" aria-labelledby="new-artisan-title">
      <Typography variant="h2" id="new-artisan-title">Nouvel artisan</Typography>
      <Stack component="form" onSubmit={submit} noValidate spacing={2}>
        {create.isError && <ErrorMessage error={create.error} />}
        <TextField
          {...errorProps('name')}
          label="Nom"
          autoComplete="organization"
          value={form.name}
          onChange={set('name')}
          slotProps={{ htmlInput: { required: true } }}
        />
        <TextField {...errorProps('trade')} select label="Métier" value={form.trade} onChange={set('trade')} slotProps={{ htmlInput: { required: true } }}>
          <option value="">Choisir un métier</option>
          {TRADES.map((trade) => (
            <option key={trade} value={trade}>
              {TRADE_LABELS[trade]}
            </option>
          ))}
        </TextField>
        <TextField
          {...errorProps('phone')}
          label="Téléphone"
          type="tel"
          autoComplete="tel"
          value={form.phone}
          onChange={set('phone')}
          slotProps={{ htmlInput: { required: true, inputMode: 'tel', pattern: '0[1-9][0-9]{8}' } }}
        />
        <div>
          <Button type="submit" variant="contained" disabled={create.isPending}>
            {create.isPending ? 'Ajout…' : 'Ajouter l’artisan'}
          </Button>
        </div>
      </Stack>
    </Box>
  )
}
