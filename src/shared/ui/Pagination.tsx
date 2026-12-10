import MuiPagination from '@mui/material/Pagination'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'

interface Props {
  /** Nom de l'élément compté, au singulier (« intervention », « client ») ; le pluriel prend un s. */
  unit: string
  /** Pluriel irrégulier (« devis »). */
  units?: string
  page: number
  totalPages: number
  totalElements: number
  onPage: (page: number) => void
}

const ITEM_LABELS: Record<string, string> = { previous: 'Précédent', next: 'Suivant', first: 'Première page', last: 'Dernière page' }

/** `page` de l'API commence à 0, celle de MUI à 1. */
export function Pagination({ unit, units = `${unit}s`, page, totalPages, totalElements, onPage }: Props) {
  return (
    <Stack component="nav" aria-label="Pagination" direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2, mt: 2 }}>
      <Typography variant="body2" color="text.secondary" className="num">
        {totalElements} {totalElements > 1 ? units : unit} · page {page + 1} sur {Math.max(totalPages, 1)}
      </Typography>
      <MuiPagination
        count={Math.max(totalPages, 1)}
        page={page + 1}
        shape="rounded"
        onChange={(_, next) => { onPage(next - 1) }}
        getItemAriaLabel={(type, item) => (type === 'page' ? `Page ${String(item)}` : ITEM_LABELS[type] ?? type)}
      />
    </Stack>
  )
}
