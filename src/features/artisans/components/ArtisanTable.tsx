import Chip from '@mui/material/Chip'
import Link from '@mui/material/Link'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import { Link as RouterLink } from 'react-router'
import type { Artisan } from '../../../shared/api/types'
import { BADGE_TONES } from '../../../shared/ui/badgeTones'
import { formatPhone } from '../../../shared/ui/format'
import { ENGAGEMENT_TYPE_LABELS, TRADE_LABELS } from '../../../shared/ui/labels'
import { OnboardingBadge } from './OnboardingBadge'

/** Le lien du nom couvre toute la ligne : un seul arrêt clavier par ligne, aucune action par ligne. */
const rowLink = { fontWeight: 500, textDecoration: 'none', '&::after': { content: '""', position: 'absolute', inset: 0 } }

export function ArtisanTable({ artisans }: { artisans: Artisan[] }) {
  return (
    <TableContainer>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Nom</TableCell>
            <TableCell>Métiers</TableCell>
            <TableCell>Type</TableCell>
            <TableCell>Téléphone</TableCell>
            <TableCell>Statut</TableCell>
            <TableCell>État</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {artisans.map((artisan) => (
            <TableRow key={artisan.id} hover sx={{ position: 'relative' }}>
              <TableCell>
                <Link component={RouterLink} to={`/artisans/${String(artisan.id)}`} sx={rowLink}>{artisan.name}</Link>
              </TableCell>
              <TableCell>{artisan.trades.map((trade) => TRADE_LABELS[trade]).join(', ')}</TableCell>
              <TableCell>{ENGAGEMENT_TYPE_LABELS[artisan.engagementType]}</TableCell>
              <TableCell className="num">{formatPhone(artisan.phone)}</TableCell>
              <TableCell><OnboardingBadge status={artisan.onboardingStatus} /></TableCell>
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
