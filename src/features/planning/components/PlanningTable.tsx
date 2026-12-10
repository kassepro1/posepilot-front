import Box from '@mui/material/Box'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import { SLOTS } from '../../../shared/api/types'
import { capitalize, formatDayShort } from '../../../shared/ui/format'
import { SLOT_LABELS, TRADE_LABELS } from '../../../shared/ui/labels'
import type { Planning } from '../types'
import { PlanningCell } from './PlanningCell'

/** Colonnes de même largeur (`table-layout: fixed`) ; colonne de l'intervenant figée pendant le défilement horizontal (mobile). */
const sticky = { position: 'sticky', left: 0, zIndex: 1, bgcolor: 'background.paper', borderRight: 1, borderColor: 'divider' } as const

/**
 * Le planning reçu, tel quel : lignes et cellules dans l'ordre de E40. Vraie table (en-têtes de colonne pour
 * les jours et les demi-journées, de ligne pour l'intervenant) dans un conteneur qui défile seul.
 */
export function PlanningTable({ planning, label }: { planning: Planning; label: string }) {
  return (
    <TableContainer sx={{ border: 1, borderColor: 'divider', borderRadius: 1 }}>
      <Table size="small" aria-label={label} sx={{ minWidth: 960, tableLayout: 'fixed', '& th': { px: 1, py: 0.75 } }}>
        <TableHead>
          <TableRow>
            <TableCell scope="col" rowSpan={2} sx={{ ...sticky, bgcolor: 'grey.50', width: 160 }}>Intervenant</TableCell>
            {planning.days.map((day) => (
              <TableCell key={day} scope="colgroup" colSpan={2} align="center" className="num" sx={{ color: 'text.primary', borderLeft: 1, borderLeftColor: 'divider' }}>{formatDayShort(day)}</TableCell>
            ))}
          </TableRow>
          <TableRow>
            {planning.days.flatMap((day) => SLOTS.map((slot) => (
              <TableCell key={`${day}-${slot}`} scope="col" align="center" sx={{ fontSize: '0.75rem', fontWeight: 400, ...(slot === 'MORNING' && { borderLeft: 1, borderLeftColor: 'divider' }) }}>{capitalize(SLOT_LABELS[slot])}</TableCell>
            )))}
          </TableRow>
        </TableHead>
        <TableBody>
          {planning.artisans.map((row) => (
            <TableRow key={row.artisan.id}>
              <TableCell component="th" scope="row" sx={{ ...sticky, verticalAlign: 'top' }}>
                <Box sx={{ fontWeight: 500 }}>{row.artisan.name}</Box>
                {row.artisan.trades.length > 0 && (
                  <Box sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>{row.artisan.trades.map((trade) => TRADE_LABELS[trade]).join(', ')}</Box>
                )}
              </TableCell>
              {row.slots.map((slot) => <PlanningCell key={`${slot.date}-${slot.slot}`} artisanName={row.artisan.name} slot={slot} />)}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
