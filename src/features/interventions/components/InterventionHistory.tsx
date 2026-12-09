import Box from '@mui/material/Box'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import { EmptyState } from '../../../shared/ui/EmptyState'
import { StatusBadge } from '../../../shared/ui/StatusBadge'
import { formatDateTime } from '../../../shared/ui/format'
import type { HistoryEntry } from '../types'

/** Dans l'ordre reçu de l'API (trié par date croissante). */
export function InterventionHistory({ history }: { history: HistoryEntry[] }) {
  return (
    <Box component="section" aria-labelledby="history-title" sx={{ mt: 4, pt: 3, borderTop: 1, borderColor: 'divider' }}>
      <Typography variant="h2" id="history-title">Historique</Typography>
      {history.length === 0 ? (
        <EmptyState>Aucun changement de statut pour l’instant.</EmptyState>
      ) : (
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Date</TableCell>
                <TableCell>Depuis</TableCell>
                <TableCell>Vers</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {history.map((entry) => (
                <TableRow key={`${entry.at}-${entry.to}`}>
                  <TableCell className="num">{formatDateTime(entry.at)}</TableCell>
                  <TableCell><StatusBadge status={entry.from} /></TableCell>
                  <TableCell><StatusBadge status={entry.to} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  )
}
