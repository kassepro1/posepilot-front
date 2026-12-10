import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState, type SubmitEvent } from 'react'
import { ApiError } from '../../../shared/api/ApiError'
import { SLOTS } from '../../../shared/api/types'
import { capitalize } from '../../../shared/ui/format'
import { SLOT_LABELS, WHOLE_DAYS_LABEL } from '../../../shared/ui/labels'
import { localToday, oneYearAfter } from '../../../shared/ui/today'
import { useAddUnavailability, useReloadAvailability } from '../api'
import type { UnavailabilityInput } from '../types'
import { toUnavailabilityRequest, validateUnavailability, type UnavailabilityErrors } from '../validation'
import { WriteError } from './WriteError'

const FIELD_IDS: Record<keyof UnavailabilityInput, string> = { dateFrom: 'absence-from', dateTo: 'absence-to', slot: 'absence-slot', reason: 'absence-reason' }
const FIELDS = Object.keys(FIELD_IDS) as (keyof UnavailabilityInput)[]
const EMPTY: UnavailabilityInput = { dateFrom: '', dateTo: '', slot: '', reason: '' }
/**
 * Codes de date sans champ `errors` (contrat §4) : `DATE_IN_PAST` vise « Du » ; `DATE_TOO_FAR` peut venir de « Du » ou
 * de « Au » (précision de l'orchestrateur, 2026-12-10) : il s'affiche sous les deux dates de la période.
 */
const DATE_FIELDS: Record<string, (keyof UnavailabilityInput)[]> = { DATE_IN_PAST: ['dateFrom'], DATE_TOO_FAR: ['dateFrom', 'dateTo'] }

/** Erreur de l'API visant un champ : `errors[]`, ou le `detail` d'un code de date pour les champs qu'il vise. */
function serverFieldError(error: unknown, field: keyof UnavailabilityInput): string | undefined {
  if (!(error instanceof ApiError)) return undefined
  if (error.code !== null && DATE_FIELDS[error.code]?.includes(field)) return error.detail
  return error.fieldError(field)
}

/** Déclarer une absence (E34). La présence d'un rendez-vous sur la période se lit dans la réponse, jamais ici. */
export function UnavailabilityForm({ id, busy }: { id: string; busy: boolean }) {
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState<UnavailabilityErrors>({})
  const add = useAddUnavailability(id)
  const reload = useReloadAvailability(id)
  const today = localToday()
  const fieldError = (field: keyof UnavailabilityInput) => errors[field] ?? serverFieldError(add.error, field)
  // Un refus qui vise un champ s'affiche sous ce champ seulement ; les autres au-dessus du formulaire.
  const generalError = FIELDS.some((field) => serverFieldError(add.error, field)) ? null : add.error
  const fieldProps = (field: keyof UnavailabilityInput) => ({
    id: FIELD_IDS[field],
    value: form[field],
    onChange: (event: { target: { value: string } }) => {
      setForm((current) => ({ ...current, [field]: event.target.value }))
      setErrors((current) => ({ ...current, [field]: undefined }))
      add.reset()
    },
    error: Boolean(fieldError(field)),
    helperText: fieldError(field),
  })

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return // anti double soumission : Entrée ou double-clic avant le rendu
    const found = validateUnavailability(form, today)
    setErrors(found)
    const firstInvalid = FIELDS.find((field) => found[field])
    if (firstInvalid) {
      document.getElementById(FIELD_IDS[firstInvalid])?.focus()
      return
    }
    add.mutate(toUnavailabilityRequest(form), { onSuccess: () => { setForm(EMPTY) } })
  }

  return (
    <Box component="form" aria-labelledby="absence-form-title" sx={{ mt: 4 }} onSubmit={submit} noValidate>
      <Typography component="h3" id="absence-form-title" sx={{ fontWeight: 600, mb: 0.5 }}>Déclarer une absence</Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
        Dates incluses. Une absence ne peut pas couvrir un rendez-vous déjà planifié.
      </Typography>
      <WriteError error={generalError} onReload={() => { add.reset(); void reload() }} />
      <Box sx={{ display: 'grid', gap: 2, alignItems: 'start', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, minmax(0, 190px)) minmax(0, 1fr)' } }}>
        <TextField {...fieldProps('dateFrom')} label="Du" type="date" slotProps={{ htmlInput: { required: true, min: today, max: oneYearAfter(today) } }} />
        <TextField {...fieldProps('dateTo')} label="Au" type="date" slotProps={{ htmlInput: { required: true, min: form.dateFrom || today, max: oneYearAfter(today) } }} />
        <TextField {...fieldProps('slot')} select label="Demi-journées">
          <option value="">{WHOLE_DAYS_LABEL}</option>
          {SLOTS.map((slot) => <option key={slot} value={slot}>{capitalize(SLOT_LABELS[slot])}</option>)}
        </TextField>
        <TextField
          {...fieldProps('reason')}
          label="Motif (facultatif)"
          autoComplete="off"
          helperText={fieldError('reason') ?? 'Congés, formation… 200 caractères au plus.'}
        />
      </Box>
      <Button type="submit" variant="outlined" disabled={busy} sx={{ mt: 2 }}>
        {add.isPending ? 'Envoi…' : 'Déclarer l’absence'}
      </Button>
    </Box>
  )
}
