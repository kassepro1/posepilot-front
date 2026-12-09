import Chip from '@mui/material/Chip'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import type { Artisan } from '../../../shared/api/types'
import { BADGE_TONES } from '../../../shared/ui/badgeTones'
import { formatPhone } from '../../../shared/ui/format'
import { TRADE_LABELS } from '../../../shared/ui/labels'

export function ArtisanTable({ artisans }: { artisans: Artisan[] }) {
  return (
    <TableContainer>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Nom</TableCell>
            <TableCell>Métier</TableCell>
            <TableCell>Téléphone</TableCell>
            <TableCell>État</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {artisans.map((artisan) => (
            <TableRow key={artisan.id}>
              <TableCell>{artisan.name}</TableCell>
              <TableCell>{TRADE_LABELS[artisan.trade]}</TableCell>
              <TableCell className="num">{formatPhone(artisan.phone)}</TableCell>
              <TableCell>
                <Chip label={artisan.active ? 'Actif' : 'Inactif'} {...BADGE_TONES[artisan.active ? 'planned' : 'off']} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
