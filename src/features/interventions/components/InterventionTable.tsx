import Link from '@mui/material/Link'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import { Link as RouterLink } from 'react-router'
import { Absent } from '../../../shared/ui/Absent'
import { StatusBadge } from '../../../shared/ui/StatusBadge'
import { formatSchedule } from '../../../shared/ui/format'
import { TRADE_LABELS } from '../../../shared/ui/labels'
import type { InterventionSummary } from '../types'

/** Le lien de la référence couvre toute la ligne : un seul arrêt clavier par ligne. */
const rowLink = { fontWeight: 500, textDecoration: 'none', '&::after': { content: '""', position: 'absolute', inset: 0 } }

interface Props {
  interventions: InterventionSummary[]
  /** Colonne « Client » : absente quand la liste est celle d'un seul client (espace client, fiche client). */
  showCustomer?: boolean
}

/** La ligne entière mène au détail ; aucune action par ligne. */
export function InterventionTable({ interventions, showCustomer = true }: Props) {
  return (
    <TableContainer>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Référence</TableCell>
            {showCustomer && <TableCell>Client</TableCell>}
            <TableCell>Métier</TableCell>
            <TableCell>Statut</TableCell>
            <TableCell>Rendez-vous</TableCell>
            <TableCell>Artisan</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {interventions.map((intervention) => (
            <TableRow key={intervention.id} hover sx={{ position: 'relative' }}>
              <TableCell className="num">
                <Link component={RouterLink} to={`/interventions/${String(intervention.id)}`} sx={rowLink}>
                  {intervention.reference}
                </Link>
              </TableCell>
              {showCustomer && <TableCell>{intervention.customerName}</TableCell>}
              <TableCell>{TRADE_LABELS[intervention.trade]}</TableCell>
              <TableCell>
                <StatusBadge status={intervention.status} />
              </TableCell>
              <TableCell className="num">{intervention.scheduledDate && intervention.slot ? formatSchedule(intervention.scheduledDate, intervention.slot) : <Absent />}</TableCell>
              <TableCell>{intervention.artisan?.name ?? <Absent />}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
