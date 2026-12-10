import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import { formatCents } from '../../../shared/ui/format'
import { VAT_RATE_LABELS } from '../../../shared/ui/labels'
import type { QuoteLine } from '../types'
import { formatQuantity } from '../validation'

/** Lignes d'un devis en lecture : le total de chaque ligne est celui de l'API. */
export function QuoteLinesTable({ lines }: { lines: QuoteLine[] }) {
  return (
    <TableContainer>
      <Table size="small" aria-label="Lignes du devis">
        <TableHead>
          <TableRow>
            <TableCell>Désignation</TableCell>
            <TableCell align="right">Quantité</TableCell>
            <TableCell align="right">Prix unitaire HT</TableCell>
            <TableCell align="right">TVA</TableCell>
            <TableCell align="right">Total HT</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {lines.map((line, index) => (
            <TableRow key={index}>
              <TableCell>{line.description}</TableCell>
              <TableCell className="num" align="right">{formatQuantity(line.quantity)}</TableCell>
              <TableCell className="num" align="right">{formatCents(line.unitPriceExclTaxCents)}</TableCell>
              <TableCell className="num" align="right">{VAT_RATE_LABELS[line.vatRate]}</TableCell>
              <TableCell className="num" align="right">{formatCents(line.lineExclTaxCents)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
