import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import { useMemo, useState } from 'react'
import { DAYS_OF_WEEK, SLOTS, type DayOfWeek, type Slot } from '../../../shared/api/types'
import { capitalize } from '../../../shared/ui/format'
import { DAY_LABELS, SLOT_LABELS } from '../../../shared/ui/labels'
import { useReloadAvailability, useSaveWeekly } from '../api'
import type { Availability } from '../types'
import { WriteError } from './WriteError'

const key = (day: DayOfWeek, slot: Slot) => `${day}:${slot}`

interface Props {
  id: string
  availability: Availability
  /** Une écriture sur ces disponibilités est en cours : actions désactivées. */
  busy: boolean
}

/**
 * Modèle hebdomadaire (E33) : 7 jours × 2 demi-journées en cases à cocher natives (clavier : Tab, Espace).
 * La grille montre `weekly` tel que reçu, ou la saisie en cours ; elle ne déduit rien des absences.
 */
export function WeeklyGrid({ id, availability, busy }: Props) {
  const save = useSaveWeekly(id)
  const reload = useReloadAvailability(id)
  // Saisie non enregistrée ; `null` : la grille reçue. Gardée après un refus, oubliée après succès ou « Recharger ».
  const [draft, setDraft] = useState<ReadonlySet<string> | null>(null)
  const saved = useMemo(() => new Set(availability.weekly.map((entry) => key(entry.dayOfWeek, entry.slot))), [availability.weekly])
  const selected = draft ?? saved
  const dirty = draft !== null && (draft.size !== saved.size || [...draft].some((entry) => !saved.has(entry)))

  const toggle = (day: DayOfWeek, slot: Slot) => {
    save.reset()
    setDraft((current) => {
      const next = new Set(current ?? saved)
      if (!next.delete(key(day, slot))) next.add(key(day, slot))
      return next
    })
  }
  const discard = () => { save.reset(); setDraft(null) }
  const submit = () => {
    if (busy) return // anti double soumission : double-clic avant le rendu
    // Toute la liste, dans l'ordre du contrat (jour puis créneau) : elle remplace le modèle.
    const weekly = DAYS_OF_WEEK.flatMap((dayOfWeek) => SLOTS.filter((slot) => selected.has(key(dayOfWeek, slot))).map((slot) => ({ dayOfWeek, slot })))
    save.mutate({ weekly, version: availability.version }, { onSuccess: () => { setDraft(null) } })
  }

  return (
    <Box component="section" aria-labelledby="weekly-title" sx={{ mb: 5 }}>
      <Typography variant="h2" id="weekly-title">Semaine type</Typography>
      <Typography sx={{ color: 'text.secondary', mb: 2 }}>
        Cochez les demi-journées travaillées chaque semaine : un rendez-vous ne se planifie que sur l’une d’elles.
      </Typography>
      <WriteError error={save.error} onReload={() => { discard(); void reload() }} />
      <TableContainer sx={{ mb: 2 }}>
        <Table size="small" aria-label="Semaine type" sx={{ width: 'auto', '& td, & th': { px: 1.5 } }}>
          <TableHead>
            <TableRow>
              <TableCell>Demi-journée</TableCell>
              {DAYS_OF_WEEK.map((day) => <TableCell key={day} align="center" sx={{ minWidth: 84 }}>{DAY_LABELS[day]}</TableCell>)}
            </TableRow>
          </TableHead>
          <TableBody>
            {SLOTS.map((slot) => (
              <TableRow key={slot}>
                <TableCell component="th" scope="row" sx={{ fontWeight: 500, whiteSpace: 'nowrap' }}>{capitalize(SLOT_LABELS[slot])}</TableCell>
                {DAYS_OF_WEEK.map((day) => {
                  const checked = selected.has(key(day, slot))
                  return (
                    <TableCell key={day} align="center" padding="none" sx={{ bgcolor: checked ? 'action.selected' : undefined }}>
                      <Checkbox
                        checked={checked}
                        disabled={busy}
                        onChange={() => { toggle(day, slot) }}
                        slotProps={{ input: { 'aria-label': `${DAY_LABELS[day]} ${SLOT_LABELS[slot]}` } }}
                      />
                    </TableCell>
                  )
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
        <Button variant="contained" disabled={!dirty || busy} onClick={submit}>
          {save.isPending ? 'Enregistrement…' : 'Enregistrer la semaine type'}
        </Button>
        {dirty && !save.isPending && <Button onClick={discard}>Annuler les modifications</Button>}
        {dirty && <Typography variant="body2" sx={{ color: 'text.secondary' }}>Modifications non enregistrées.</Typography>}
        {save.isSuccess && !dirty && <Typography role="status" variant="body2" sx={{ color: 'text.secondary' }}>Semaine type enregistrée.</Typography>}
      </Stack>
    </Box>
  )
}
