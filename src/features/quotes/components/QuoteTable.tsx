import Link from '@mui/material/Link'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import { Link as RouterLink } from 'react-router'
import { Absent } from '../../../shared/ui/Absent'
import { formatCents, formatDate } from '../../../shared/ui/format'
import { QuoteStatusBadge } from '../../../shared/ui/QuoteStatusBadge'
import type { QuoteSummary } from '../types'

/** Le lien du numéro couvre toute la ligne : un seul arrêt clavier par ligne (comme les autres listes). */
const rowLink = { fontWeight: 500, textDecoration: 'none', '&::after': { content: '""', position: 'absolute', inset: 0 } }

interface Props {
  quotes: QuoteSummary[]
  /** Colonne « Client » : liste du magasin ; l'espace client ne la montre pas (tous ses devis sont à lui). */
  withCustomer: boolean
}

/** Liste des devis : montants tels que reçus de l'API, au format français. Aucune action par ligne. */
export function QuoteTable({ quotes, withCustomer }: Props) {
  return (
    <TableContainer>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Numéro</TableCell>
            <TableCell>Intervention</TableCell>
            {withCustomer && <TableCell>Client</TableCell>}
            <TableCell>Statut</TableCell>
            <TableCell>Valable jusqu’au</TableCell>
            <TableCell align="right">Total TTC</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {quotes.map((quote) => (
            <TableRow key={quote.id} hover sx={{ position: 'relative' }}>
              <TableCell className="num">
                <Link component={RouterLink} to={`/quotes/${String(quote.id)}`} sx={rowLink}>{quote.number}</Link>
              </TableCell>
              <TableCell className="num">{quote.interventionReference}</TableCell>
              {withCustomer && <TableCell>{quote.customerName}</TableCell>}
              <TableCell><QuoteStatusBadge status={quote.status} /></TableCell>
              <TableCell className="num">{quote.validUntil ? formatDate(quote.validUntil) : <Absent />}</TableCell>
              <TableCell className="num" align="right">{formatCents(quote.totalInclTaxCents)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
