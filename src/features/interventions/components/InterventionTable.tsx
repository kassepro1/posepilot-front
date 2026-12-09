import Link from '@mui/material/Link'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import type { ReactNode } from 'react'
import { Link as RouterLink } from 'react-router'
import { Absent } from '../../../shared/ui/Absent'
import { StatusBadge } from '../../../shared/ui/StatusBadge'
import { formatSchedule } from '../../../shared/ui/format'
import { TRADE_LABELS } from '../../../shared/ui/labels'
import type { InterventionSummary } from '../types'

/** Le lien de la référence couvre toute la ligne : un seul arrêt clavier par ligne. */
const rowLink = { fontWeight: 500, textDecoration: 'none', '&::after': { content: '""', position: 'absolute', inset: 0 } }

type Column = 'reference' | 'customer' | 'address' | 'trade' | 'status' | 'schedule' | 'artisan'

const COLUMNS: Record<Column, { header: string; num?: boolean; cell: (intervention: InterventionSummary) => ReactNode }> = {
  reference: {
    header: 'Référence',
    num: true,
    cell: (intervention) => (
      <Link component={RouterLink} to={`/interventions/${String(intervention.id)}`} sx={rowLink}>{intervention.reference}</Link>
    ),
  },
  customer: { header: 'Client', cell: (intervention) => intervention.customerName },
  address: { header: 'Adresse', cell: (intervention) => intervention.address },
  trade: { header: 'Métier', cell: (intervention) => TRADE_LABELS[intervention.trade] },
  status: { header: 'Statut', cell: (intervention) => <StatusBadge status={intervention.status} /> },
  schedule: {
    header: 'Rendez-vous',
    num: true,
    cell: (intervention) => (intervention.scheduledDate && intervention.slot ? formatSchedule(intervention.scheduledDate, intervention.slot) : <Absent />),
  },
  artisan: { header: 'Artisan', cell: (intervention) => intervention.artisan?.name ?? <Absent /> },
}

/** Colonnes de chaque usage : liste du magasin, liste d'un seul client (espace client, fiche), rendez-vous de l'intervenant. */
const VARIANTS = {
  all: ['reference', 'customer', 'trade', 'status', 'schedule', 'artisan'],
  oneCustomer: ['reference', 'trade', 'status', 'schedule', 'artisan'],
  appointments: ['schedule', 'reference', 'customer', 'address', 'status'],
} satisfies Record<string, Column[]>

interface Props {
  interventions: InterventionSummary[]
  variant?: keyof typeof VARIANTS
}

/** La ligne entière mène au détail ; aucune action par ligne. */
export function InterventionTable({ interventions, variant = 'all' }: Props) {
  const columns: Column[] = VARIANTS[variant]
  return (
    <TableContainer>
      <Table size="small">
        <TableHead>
          <TableRow>
            {columns.map((column) => <TableCell key={column}>{COLUMNS[column].header}</TableCell>)}
          </TableRow>
        </TableHead>
        <TableBody>
          {interventions.map((intervention) => (
            <TableRow key={intervention.id} hover sx={{ position: 'relative' }}>
              {columns.map((column) => (
                <TableCell key={column} className={COLUMNS[column].num ? 'num' : undefined}>{COLUMNS[column].cell(intervention)}</TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
