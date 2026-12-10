import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { memo, useCallback, useEffect, useState, type SubmitEvent } from 'react'
import { ApiError } from '../../../shared/api/ApiError'
import { VAT_RATES, type VatRate } from '../../../shared/api/types'
import { Absent } from '../../../shared/ui/Absent'
import { formatCents } from '../../../shared/ui/format'
import { VAT_RATE_LABELS } from '../../../shared/ui/labels'
import type { QuoteDetail, QuoteLineRequest } from '../types'
import { hasLineErrors, lineToInput, MAX_LINES, toLineRequest, validateLines, type LineErrors, type LineInput } from '../validation'
import { QuoteTotals } from './QuoteTotals'

type Field = keyof LineErrors

/** Champ de la saisie → champ du contrat dans `errors[]` (`lines[0].unitPriceExclTaxCents`). */
const SERVER_FIELDS: Record<Field | 'vatRate', string> = {
  description: 'description',
  quantity: 'quantity',
  price: 'unitPriceExclTaxCents',
  vatRate: 'vatRate',
}
const FIELDS: Field[] = ['description', 'quantity', 'price']

interface EditedLine {
  /** Clé React stable (une ligne retirée ne décale pas l'état des suivantes). */
  key: number
  input: LineInput
  /** Total HT renvoyé par l'API pour cette ligne ; `null` dès qu'elle est modifiée ou si elle est neuve. */
  total: number | null
}

interface Props {
  /** Devis enregistré (édition d'un brouillon) ; absent : création. */
  quote?: QuoteDetail
  submitLabel: string
  pendingLabel: string
  pending: boolean
  /** Une écriture est en cours sur ce devis : envoi bloqué (anti double soumission). */
  busy: boolean
  /** Erreur de la dernière écriture : ses `errors[]` s'affichent sous les champs visés. */
  serverError: unknown
  onSubmit: (lines: QuoteLineRequest[]) => void
  onDirtyChange?: (dirty: boolean) => void
}

const emptyLine = (key: number): EditedLine => ({ key, input: { description: '', quantity: '', price: '', vatRate: 'VAT_20' }, total: null })
const fieldId = (index: number, field: Field | 'vatRate') => `quote-line-${String(index)}-${field}`

/**
 * Lignes d'un brouillon : désignation, quantité, prix unitaire HT en euros, taux de TVA. **Aucun montant
 * n'est calculé** : le total d'une ligne et les totaux du devis sont ceux de la dernière réponse de l'API ;
 * une ligne modifiée perd le sien, et les totaux sont marqués « avant modification » jusqu'à l'enregistrement.
 * Le parent remonte ce composant (clé = `version`) après chaque enregistrement réussi.
 */
export function QuoteLinesEditor({ quote, submitLabel, pendingLabel, pending, busy, serverError, onSubmit, onDirtyChange }: Props) {
  const [lines, setLines] = useState<EditedLine[]>(() =>
    quote ? quote.lines.map((line, index) => ({ key: index, input: lineToInput(line), total: line.lineExclTaxCents })) : [emptyLine(0)],
  )
  const [nextKey, setNextKey] = useState(lines.length)
  const [dirty, setDirty] = useState(false)
  const [errors, setErrors] = useState<{ lines?: string; perLine: Record<number, LineErrors> }>({ perLine: {} })

  // Rappels stables (mise à jour fonctionnelle) : une ligne non touchée ne se rend pas à nouveau (LineRow mémorisé).
  const markDirty = useCallback(() => { setDirty(true) }, [])
  useEffect(() => { if (dirty) onDirtyChange?.(true) }, [dirty, onDirtyChange])
  const update = useCallback((key: number, patch: Partial<LineInput>) => {
    setLines((current) => current.map((line) => (line.key === key ? { ...line, input: { ...line.input, ...patch }, total: null } : line)))
    markDirty()
    setErrors((current) => {
      const own = Object.fromEntries(Object.entries(current.perLine[key] ?? {}).filter(([field]) => !(field in patch)))
      return { ...current, perLine: { ...current.perLine, [key]: own } }
    })
  }, [markDirty])
  const remove = useCallback((key: number) => {
    setLines((current) => current.filter((line) => line.key !== key))
    markDirty()
  }, [markDirty])
  const add = () => {
    if (lines.length >= MAX_LINES) return
    setLines([...lines, emptyLine(nextKey)])
    setNextKey(nextKey + 1)
    markDirty()
    setErrors((current) => ({ ...current, lines: undefined }))
  }

  const apiError = serverError instanceof ApiError ? serverError : null
  const linesError = errors.lines ?? apiError?.fieldError('lines')

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return // anti double soumission : Entrée ou double-clic avant le rendu
    const found = validateLines(lines.map((line) => line.input))
    setErrors({ lines: found.lines, perLine: Object.fromEntries(lines.map((line, index) => [line.key, found.perLine[index] ?? {}])) })
    if (hasLineErrors(found)) {
      const index = found.perLine.findIndex((line) => Object.keys(line).length > 0)
      const field = FIELDS.find((name) => found.perLine[index]?.[name])
      if (field) document.getElementById(fieldId(index, field))?.focus()
      return
    }
    onSubmit(lines.map((line) => toLineRequest(line.input)))
  }

  return (
    <Box component="form" onSubmit={submit} noValidate aria-label="Lignes du brouillon">
      <TableContainer>
        <Table size="small" aria-label="Lignes du devis" sx={{ '& td': { verticalAlign: 'top', borderBottom: 0, px: 0.75, py: 0.75 }, '& th': { px: 0.75 } }}>
          <TableHead>
            <TableRow>
              <TableCell sx={{ minWidth: 220 }}>Désignation</TableCell>
              <TableCell sx={{ width: 130 }}>Quantité</TableCell>
              <TableCell sx={{ width: 160 }}>Prix unitaire HT (€)</TableCell>
              <TableCell sx={{ width: 110 }}>TVA</TableCell>
              <TableCell align="right" sx={{ width: 120 }}>Total HT</TableCell>
              <TableCell sx={{ width: 90 }}><Box component="span" sx={visuallyHidden}>Retirer</Box></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {lines.map((line, index) => (
              <LineRow key={line.key} line={line} index={index} errors={errors.perLine[line.key]} apiError={apiError} onChange={update} onRemove={remove} />
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 2, mt: 1.5, flexWrap: 'wrap' }}>
        <Button variant="outlined" size="small" onClick={add} disabled={lines.length >= MAX_LINES}>Ajouter une ligne</Button>
        {lines.length >= MAX_LINES && <Typography variant="body2" color="text.secondary">50 lignes au plus.</Typography>}
        {linesError && <Typography variant="body2" color="error" role="alert">{linesError}</Typography>}
      </Stack>
      {lines.some((line) => line.total === null) && <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
        Un tiret dans « Total HT » : la ligne est neuve ou modifiée ; son total sera calculé par le serveur à l’enregistrement.
      </Typography>}

      <QuoteTotals quote={quote ?? null} stale={dirty} />

      <Stack direction="row" sx={{ justifyContent: 'flex-end', mt: 3 }}>
        <Button type="submit" variant={dirty || !quote ? 'contained' : 'outlined'} disabled={busy}>
          {pending ? pendingLabel : submitLabel}
        </Button>
      </Stack>
    </Box>
  )
}

/** En `sx`, `width: 1` voudrait dire 100 % : les tailles s'écrivent en pixels. */
const visuallyHidden = { position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }

interface RowProps {
  line: EditedLine
  index: number
  /** Messages locaux de cette ligne (identité stable tant qu'ils ne changent pas). */
  errors: LineErrors | undefined
  apiError: ApiError | null
  onChange: (key: number, patch: Partial<LineInput>) => void
  onRemove: (key: number) => void
}

/** Une ligne de saisie : message local, sinon celui de l'API (`errors[]` : `lines[<index>].<champ>`), sous le champ. */
const LineRow = memo(function LineRow({ line, index, errors, apiError, onChange, onRemove }: RowProps) {
  const fieldError = (field: Field | 'vatRate') =>
    (field !== 'vatRate' ? errors?.[field] : undefined) ?? apiError?.fieldError(`lines[${String(index)}].${SERVER_FIELDS[field]}`)
  const label = (text: string) => `${text}, ligne ${String(index + 1)}`
  const textField = (field: Field, text: string, extra: object = {}) => {
    const error = fieldError(field)
    return (
      <TextField
        id={fieldId(index, field)}
        value={line.input[field]}
        onChange={(e) => { onChange(line.key, { [field]: e.target.value }) }}
        error={Boolean(error)}
        helperText={error}
        slotProps={{ htmlInput: { 'aria-label': label(text), ...extra } }}
      />
    )
  }
  const vatError = fieldError('vatRate')
  return (
    <TableRow>
      <TableCell>{textField('description', 'Désignation', { maxLength: 200 })}</TableCell>
      <TableCell>{textField('quantity', 'Quantité', { inputMode: 'decimal' })}</TableCell>
      <TableCell>{textField('price', 'Prix unitaire HT (€)', { inputMode: 'decimal' })}</TableCell>
      <TableCell>
        <TextField
          id={fieldId(index, 'vatRate')}
          select
          value={line.input.vatRate}
          onChange={(e) => { onChange(line.key, { vatRate: e.target.value as VatRate }) }}
          error={Boolean(vatError)}
          helperText={vatError}
          slotProps={{ htmlInput: { 'aria-label': label('TVA') } }}
        >
          {VAT_RATES.map((rate) => <option key={rate} value={rate}>{VAT_RATE_LABELS[rate]}</option>)}
        </TextField>
      </TableCell>
      <TableCell align="right" className="num" sx={{ pt: '14px !important' }}>
        {line.total !== null ? formatCents(line.total) : <Absent />}
      </TableCell>
      <TableCell sx={{ pt: '6px !important' }}>
        <Button size="small" onClick={() => { onRemove(line.key) }} aria-label={`Retirer la ligne ${String(index + 1)}`}>Retirer</Button>
      </TableCell>
    </TableRow>
  )
})
