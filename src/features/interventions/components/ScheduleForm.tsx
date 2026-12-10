import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useMemo, useState, type SubmitEvent } from 'react'
import { ApiError } from '../../../shared/api/ApiError'
import { SLOTS, type Slot } from '../../../shared/api/types'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { capitalize, formatTime } from '../../../shared/ui/format'
import { SLOT_LABELS } from '../../../shared/ui/labels'
import {
  isStaleVersion,
  useAvailableArtisans,
  useInterventionBusy,
  useRefreshAvailableArtisans,
  useReloadIntervention,
  useSchedule,
} from '../api'
import { useSlotHold } from '../useSlotHold'
import { localToday, oneYearAfter, validateSchedule, validateScheduleDate, type ScheduleErrors, type ScheduleInput } from '../validation'
import { StaleVersionNotice } from '../../../shared/ui/StaleVersionNotice'

interface Props {
  interventionId: string
  /** `version` du détail affiché, lue au moment de l'envoi. */
  version: number
  onClose: () => void
}

const FIELD_IDS: Record<keyof ScheduleInput, string> = {
  scheduledDate: 'schedule-date',
  slot: 'schedule-slot',
  artisanId: 'schedule-artisan',
}
const DATE_CODES = ['DATE_IN_PAST', 'DATE_TOO_FAR']
/** Le créneau a été pris entre-temps, ou n'est plus dans les disponibilités (spec 008) : la liste est à redemander. */
const SLOT_TAKEN = ['SLOT_HELD', 'ARTISAN_UNAVAILABLE', 'OUTSIDE_AVAILABILITY']

/** Erreur de l'API visant un champ : `errors[]`, ou le `detail` d'un code de date pour le champ date. */
function serverFieldError(error: unknown, field: keyof ScheduleInput): string | undefined {
  if (!(error instanceof ApiError)) return undefined
  if (field === 'scheduledDate' && error.code !== null && DATE_CODES.includes(error.code)) return error.detail
  return error.fieldError(field)
}

/** Planification dans la page de détail. Les artisans proposés sont ceux que l'API dit disponibles. */
export function ScheduleForm({ interventionId, version, onClose }: Props) {
  const [form, setForm] = useState<ScheduleInput>({ scheduledDate: '', slot: '', artisanId: '' })
  const [errors, setErrors] = useState<ScheduleErrors>({})
  const [holdError, setHoldError] = useState<unknown>(null)
  const { scheduledDate, slot, artisanId } = form
  const today = localToday()

  const available = useAvailableArtisans(interventionId, scheduledDate, slot, !validateScheduleDate(scheduledDate, today))
  const refreshAvailable = useRefreshAvailableArtisans(interventionId)
  const reload = useReloadIntervention(interventionId)
  const schedule = useSchedule(interventionId)
  const busy = useInterventionBusy(interventionId)

  const choice = useMemo(
    () => (scheduledDate && slot && artisanId ? { artisanId: Number(artisanId), scheduledDate, slot } : null),
    [scheduledDate, slot, artisanId],
  )
  const hold = useSlotHold(interventionId, choice, (error) => {
    setHoldError(error)
    if (error instanceof ApiError && error.status === 409) {
      setForm((current) => ({ ...current, artisanId: '' }))
      void refreshAvailable()
    }
  })

  const update = (patch: Partial<ScheduleInput>) => {
    setForm((current) => ({ ...current, ...patch }))
    setErrors((current) => Object.fromEntries(Object.entries(current).filter(([field]) => !(field in patch))))
    setHoldError(null)
  }
  const fieldError = (field: keyof ScheduleInput) =>
    errors[field] ?? serverFieldError(schedule.error, field) ?? serverFieldError(holdError, field)

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return // anti double soumission : Entrée ou double-clic avant le rendu
    const found = validateSchedule(form, today)
    setErrors(found)
    const firstInvalid = (Object.keys(FIELD_IDS) as (keyof ScheduleInput)[]).find((field) => found[field])
    if (firstInvalid || !slot) {
      if (firstInvalid) document.getElementById(FIELD_IDS[firstInvalid])?.focus()
      return
    }
    schedule.mutate(
      { scheduledDate, slot, artisanId: Number(artisanId), version },
      { onError: (error) => { if (error instanceof ApiError && error.code !== null && SLOT_TAKEN.includes(error.code)) void refreshAvailable() } },
    )
  }

  const artisanPlaceholder =
    !scheduledDate || !slot ? 'Choisissez d’abord une date et un créneau' : available.isPending ? 'Recherche des artisans…' : 'Choisir un artisan'

  const fieldProps = (field: keyof ScheduleInput) => ({ id: FIELD_IDS[field], error: Boolean(fieldError(field)), helperText: fieldError(field) })

  return (
    <Box component="section" id="schedule-form" aria-labelledby="schedule-title" sx={{ mb: 3, pb: 3, borderBottom: 1, borderColor: 'divider' }}>
      <Typography variant="h2" id="schedule-title">Planifier l’intervention</Typography>
      <Box
        component="form"
        onSubmit={submit}
        noValidate
        sx={{ display: 'grid', gap: 2, alignItems: 'start', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 220px))' }, '& > :not(.MuiTextField-root)': { gridColumn: '1 / -1' } }}
      >
        {isStaleVersion(schedule.error) ? (
          <StaleVersionNotice onReload={() => { schedule.reset(); void reload() }}>L’intervention a été modifiée entre-temps.</StaleVersionNotice>
        ) : (
          schedule.isError && <ErrorMessage error={schedule.error} />
        )}
        {holdError !== null && <ErrorMessage error={holdError} />}
        <TextField
          {...fieldProps('scheduledDate')}
          label="Date d’intervention"
          type="date"
          autoFocus
          value={scheduledDate}
          onChange={(e) => { update({ scheduledDate: e.target.value, artisanId: '' }) }}
          slotProps={{ htmlInput: { required: true, min: today, max: oneYearAfter(today) } }}
        />
        <TextField
          {...fieldProps('slot')}
          select
          label="Créneau"
          value={slot}
          onChange={(e) => { update({ slot: e.target.value as Slot | '', artisanId: '' }) }}
          slotProps={{ htmlInput: { required: true } }}
        >
          <option value="">Choisir un créneau</option>
          {SLOTS.map((value) => (
            <option key={value} value={value}>
              {capitalize(SLOT_LABELS[value])}
            </option>
          ))}
        </TextField>
        <TextField
          {...fieldProps('artisanId')}
          select
          label="Artisan disponible"
          disabled={!available.isSuccess || available.data.length === 0}
          value={artisanId}
          onChange={(e) => { update({ artisanId: e.target.value }) }}
          slotProps={{ htmlInput: { required: true } }}
        >
          <option value="">{artisanPlaceholder}</option>
          {available.data?.map((artisan) => (
            <option key={artisan.id} value={artisan.id}>
              {artisan.name}
            </option>
          ))}
        </TextField>
        {available.isError && <ErrorMessage error={available.error} />}
        {available.isSuccess && available.data.length === 0 && (
          <Typography color="text.secondary">Aucun artisan disponible sur ce créneau pour ce métier.</Typography>
        )}
        {hold && <Typography color="text.secondary">Créneau réservé pour vous jusqu’à {formatTime(hold.expiresAt)}.</Typography>}
        <Stack direction="row" spacing={1}>
          <Button type="submit" variant="contained" disabled={busy}>
            {schedule.isPending ? 'Planification…' : 'Confirmer la planification'}
          </Button>
          <Button onClick={onClose}>Fermer</Button>
        </Stack>
      </Box>
    </Box>
  )
}
