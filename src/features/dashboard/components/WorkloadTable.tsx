import LinearProgress from '@mui/material/LinearProgress'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import { workloadLabel } from '../../../shared/ui/labels'
import type { ArtisanWorkload } from '../types'

/**
 * Charge de la semaine, une ligne par intervenant dans l'ordre de E39. Le texte « 3 / 10 demi-journées » est la
 * donnée ; la barre le double (même nom accessible, `aria-valuetext`) et n'existe pas quand rien n'est disponible.
 */
export function WorkloadTable({ workloads, labelledBy }: { workloads: ArtisanWorkload[]; labelledBy: string }) {
  return (
    <TableContainer>
      <Table size="small" aria-labelledby={labelledBy}>
        <TableHead>
          <TableRow>
            <TableCell>Intervenant</TableCell>
            <TableCell>Demi-journées occupées</TableCell>
            <TableCell sx={{ width: '40%' }}>Charge</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {workloads.map((workload) => {
            const label = workloadLabel(workload.occupiedSlots, workload.availableSlots)
            return (
              <TableRow key={workload.artisan.id}>
                <TableCell component="th" scope="row" sx={{ fontWeight: 500 }}>{workload.artisan.name}</TableCell>
                <TableCell className="num">{label}</TableCell>
                <TableCell>
                  {workload.availableSlots > 0 && (
                    <LinearProgress
                      variant="determinate"
                      // Longueur de la barre seulement (plan §2) : jamais écrite en texte ni lue comme un taux.
                      value={(workload.occupiedSlots / workload.availableSlots) * 100}
                      aria-label={`${workload.artisan.name} : ${label}`}
                      aria-valuetext={label}
                      sx={{ height: 8, borderRadius: 1, bgcolor: 'primary.light', maxWidth: 280 }}
                    />
                  )}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
