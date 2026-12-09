import Link from '@mui/material/Link'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import { Link as RouterLink } from 'react-router'
import type { Customer } from '../../../shared/api/types'
import { Absent } from '../../../shared/ui/Absent'
import { formatPhone } from '../../../shared/ui/format'

/** Le lien du nom couvre toute la ligne : un seul arrêt clavier par ligne (comme la liste des interventions). */
const rowLink = { fontWeight: 500, textDecoration: 'none', '&::after': { content: '""', position: 'absolute', inset: 0 } }

export function CustomerTable({ customers }: { customers: Customer[] }) {
  return (
    <TableContainer>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Nom</TableCell>
            <TableCell>E-mail</TableCell>
            <TableCell>Téléphone</TableCell>
            <TableCell>Adresse</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {customers.map((customer) => (
            <TableRow key={customer.id} hover sx={{ position: 'relative' }}>
              <TableCell>
                <Link component={RouterLink} to={`/customers/${String(customer.id)}`} sx={rowLink}>
                  {customer.name}
                </Link>
              </TableCell>
              <TableCell>{customer.email ?? <Absent />}</TableCell>
              <TableCell className="num">{customer.phone ? formatPhone(customer.phone) : <Absent />}</TableCell>
              <TableCell>{customer.address ?? <Absent />}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
