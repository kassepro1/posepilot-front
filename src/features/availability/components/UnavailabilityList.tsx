import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { Absent } from '../../../shared/ui/Absent'
import { EmptyState } from '../../../shared/ui/EmptyState'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { capitalize, formatDate } from '../../../shared/ui/format'
import { SLOT_LABELS, WHOLE_DAYS_LABEL } from '../../../shared/ui/labels'
import { visuallyHidden } from '../../../shared/ui/visuallyHidden'
import { useRemoveUnavailability } from '../api'
import type { Unavailability } from '../types'

/** « du 21/12/2026 au 01/01/2027 », ou « le 15/01/2027 » pour un seul jour. */
const period = ({ dateFrom, dateTo }: Unavailability) =>
  dateFrom === dateTo ? `le ${formatDate(dateFrom)}` : `du ${formatDate(dateFrom)} au ${formatDate(dateTo)}`
const halfDays = ({ slot }: Unavailability) => (slot === null ? WHOLE_DAYS_LABEL : capitalize(SLOT_LABELS[slot]))

interface Props {
  id: string
  unavailabilities: Unavailability[]
  busy: boolean
}

/** Absences à venir (E32), telles que reçues ; retrait (E35) confirmé dans la page, au-dessus de la liste. */
export function UnavailabilityList({ id, unavailabilities, busy }: Props) {
  const remove = useRemoveUnavailability(id)
  const [removingId, setRemovingId] = useState<number | null>(null)
  // Dérivé de la liste reçue (leçon L3) : une absence qui n'y est plus ferme sa confirmation.
  const removing = unavailabilities.find((unavailability) => unavailability.id === removingId)

  if (unavailabilities.length === 0) return <EmptyState>Aucune absence prévue.</EmptyState>
  return (
    <>
      {remove.isError && <ErrorMessage error={remove.error} />}
      {removing && (
        <Box component="section" aria-labelledby="remove-title" sx={{ mb: 3, p: 2, border: 1, borderColor: 'divider', borderRadius: 1 }}>
          <Typography component="h3" id="remove-title" sx={{ fontWeight: 600 }}>{`Retirer l’absence ${period(removing)} ?`}</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1.5 }}>
            {[halfDays(removing), removing.reason].filter(Boolean).join(' · ')}. Les demi-journées redeviennent planifiables.
          </Typography>
          <Stack direction="row" spacing={1}>
            <Button variant="contained" disabled={busy} onClick={() => { if (!busy) remove.mutate(removing.id) }}>
              {remove.isPending ? 'Retrait…' : 'Confirmer le retrait'}
            </Button>
            <Button disabled={busy} onClick={() => { setRemovingId(null) }}>Annuler</Button>
          </Stack>
        </Box>
      )}
      <TableContainer>
        <Table size="small" aria-label="Absences prévues">
          <TableHead>
            <TableRow>
              <TableCell>Période</TableCell>
              <TableCell>Demi-journées</TableCell>
              <TableCell>Motif</TableCell>
              <TableCell sx={{ width: 110 }}><Box component="span" sx={visuallyHidden}>Action</Box></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {unavailabilities.map((unavailability) => (
              <TableRow key={unavailability.id} selected={unavailability.id === removingId}>
                <TableCell className="num" sx={{ whiteSpace: 'nowrap' }}>{capitalize(period(unavailability))}</TableCell>
                <TableCell>{halfDays(unavailability)}</TableCell>
                <TableCell>{unavailability.reason ?? <Absent />}</TableCell>
                <TableCell align="right">
                  <Button
                    size="small"
                    disabled={busy}
                    aria-label={`Retirer l’absence ${period(unavailability)}`}
                    onClick={() => { remove.reset(); setRemovingId(unavailability.id) }}
                  >
                    Retirer
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </>
  )
}
