import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import FormControl from '@mui/material/FormControl'
import FormControlLabel from '@mui/material/FormControlLabel'
import FormGroup from '@mui/material/FormGroup'
import FormHelperText from '@mui/material/FormHelperText'
import FormLabel from '@mui/material/FormLabel'
import Link from '@mui/material/Link'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState, type SubmitEvent } from 'react'
import { Link as RouterLink } from 'react-router'
import { ApiError } from '../../../shared/api/ApiError'
import { ENGAGEMENT_TYPES, TRADES, type Artisan, type EngagementType, type Trade } from '../../../shared/api/types'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { ENGAGEMENT_TYPE_LABELS, TRADE_LABELS } from '../../../shared/ui/labels'
import { useCreateArtisan, useUpdateArtisan } from '../api'
import type { ArtisanInput, ArtisanProfile } from '../types'
import { isValidSiret, normalizeSiret, toArtisanRequest, validateArtisan, type ArtisanErrors } from '../validation'

/** Dans l'ordre du formulaire : le focus va au premier champ fautif. */
const FIELD_IDS: Record<keyof ArtisanInput, string> = {
  name: 'artisan-name',
  engagementType: 'artisan-engagement',
  siret: 'artisan-siret',
  trades: 'artisan-trades',
  phone: 'artisan-phone',
}
const EMPTY: ArtisanInput = { name: '', trades: [], phone: '', engagementType: '', siret: '' }

const toInput = (artisan?: ArtisanProfile): ArtisanInput =>
  artisan ? { name: artisan.name, trades: artisan.trades, phone: artisan.phone, engagementType: artisan.engagementType, siret: artisan.siret ?? '' } : EMPTY

/** Aide affichée sous le SIRET pendant la saisie : jamais bloquante, jamais en erreur (l'API tranche). */
function siretHint(siret: string) {
  const digits = normalizeSiret(siret)
  if (!/^\d{14}$/.test(digits)) return '14 chiffres ; les espaces sont acceptés.'
  return isValidSiret(digits) ? 'Clé de contrôle correcte. Le serveur confirmera.' : 'La clé de contrôle ne correspond pas : vérifiez les chiffres.'
}

interface Props {
  title: string
  /** Fiche à modifier (E17, avec sa `version`) ; absente : invitation d'un intervenant (E7). */
  artisan?: ArtisanProfile
  onSaved?: () => void
  onCancel?: () => void
}

/**
 * Invitation (E7) et modification (E17) d'un artisan : mêmes champs, mêmes contrôles. Validation locale
 * pour l'ergonomie ; les erreurs de l'API (`errors[]`, `SIRET_ALREADY_USED`) s'affichent sous le champ.
 */
export function ArtisanForm({ title, artisan, onSaved, onCancel }: Props) {
  const [form, setForm] = useState(() => toInput(artisan))
  const [errors, setErrors] = useState<ArtisanErrors>({})
  const [created, setCreated] = useState<Artisan | null>(null)
  const create = useCreateArtisan()
  const update = useUpdateArtisan(String(artisan?.id ?? ''))
  const save = artisan ? update : create
  const serverError = save.error instanceof ApiError ? save.error : undefined
  // SIRET_ALREADY_USED vise le champ SIRET (contrat §3.2) : son detail s'affiche dessous, pas en bloc.
  const siretTaken = serverError?.code === 'SIRET_ALREADY_USED'
  const fieldError = (field: keyof ArtisanInput) =>
    errors[field] ?? serverError?.fieldError(field) ?? (field === 'siret' && siretTaken ? serverError.detail : undefined)
  const change = (patch: Partial<ArtisanInput>) => {
    setForm((current) => ({ ...current, ...patch }))
    setErrors((current) => Object.fromEntries(Object.entries(current).filter(([field]) => !(field in patch))))
  }
  const textProps = (field: 'name' | 'phone' | 'siret') => ({
    id: FIELD_IDS[field],
    value: form[field],
    onChange: (event: { target: { value: string } }) => { change({ [field]: event.target.value }) },
    error: Boolean(fieldError(field)),
    helperText: fieldError(field),
  })
  const toggleTrade = (trade: Trade, checked: boolean) => {
    change({ trades: TRADES.filter((t) => (t === trade ? checked : form.trades.includes(t))) })
  }

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (save.isPending) return // anti double soumission : Entrée ou double-clic avant le rendu
    const found = validateArtisan(form)
    setErrors(found)
    const firstInvalid = (Object.keys(FIELD_IDS) as (keyof ArtisanInput)[]).find((field) => found[field])
    if (firstInvalid) {
      document.getElementById(FIELD_IDS[firstInvalid])?.focus()
      return
    }
    const request = toArtisanRequest(form)
    if (artisan) update.mutate({ ...request, version: artisan.version }, { onSuccess: () => onSaved?.() })
    else create.mutate(request, { onSuccess: (saved) => { setForm(EMPTY); setCreated(saved); onSaved?.() } })
  }

  const tradesError = fieldError('trades')
  const engagementError = fieldError('engagementType')
  return (
    <Box component="section" aria-labelledby="artisan-form-title">
      <Typography variant="h2" id="artisan-form-title">{title}</Typography>
      <Stack component="form" onSubmit={submit} noValidate spacing={2.5}>
        {save.isError && !siretTaken && <ErrorMessage error={save.error} />}
        {created && !save.isError && (
          <Typography variant="body2" role="status">
            {`${created.name} est invité. `}
            <Link component={RouterLink} to={`/artisans/${String(created.id)}`}>Ouvrir sa fiche</Link>
            {' pour lui remettre un code d’invitation.'}
          </Typography>
        )}
        <TextField {...textProps('name')} label="Nom" autoComplete="organization" slotProps={{ htmlInput: { required: true } }} />

        <FormControl error={Boolean(engagementError)}>
          <FormLabel id="artisan-engagement-label" sx={{ fontSize: '0.8125rem', mb: 0.5 }}>Type d’engagement</FormLabel>
          <RadioGroup
            row
            aria-labelledby="artisan-engagement-label"
            aria-describedby={engagementError ? 'artisan-engagement-helper-text' : undefined}
            value={form.engagementType}
            onChange={(event) => { change({ engagementType: event.target.value as EngagementType }) }}
          >
            {ENGAGEMENT_TYPES.map((type, index) => (
              <FormControlLabel
                key={type}
                value={type}
                label={ENGAGEMENT_TYPE_LABELS[type]}
                control={<Radio size="small" slotProps={{ input: { id: index === 0 ? FIELD_IDS.engagementType : undefined } }} />}
              />
            ))}
          </RadioGroup>
          {engagementError && <FormHelperText id="artisan-engagement-helper-text">{engagementError}</FormHelperText>}
        </FormControl>

        {/* Ergonomie : le SIRET n'a de sens que pour un auto-entrepreneur ; la règle type ↔ SIRET est celle de l'API. */}
        {form.engagementType === 'SELF_EMPLOYED' && (
          <TextField
            {...textProps('siret')}
            label="SIRET"
            helperText={fieldError('siret') ?? siretHint(form.siret)}
            autoComplete="off"
            slotProps={{ htmlInput: { required: true, inputMode: 'numeric', maxLength: 20, className: 'num' } }}
          />
        )}

        <FormControl
          component="fieldset"
          error={Boolean(tradesError)}
          aria-describedby={tradesError ? 'artisan-trades-helper-text' : undefined}
          sx={{ border: 0, m: 0, p: 0 }}
        >
          <FormLabel component="legend" sx={{ fontSize: '0.8125rem', mb: 0.5 }}>Métiers</FormLabel>
          <FormGroup>
            {TRADES.map((trade, index) => (
              <FormControlLabel
                key={trade}
                label={TRADE_LABELS[trade]}
                control={
                  <Checkbox
                    size="small"
                    value={trade}
                    checked={form.trades.includes(trade)}
                    onChange={(event) => { toggleTrade(trade, event.target.checked) }}
                    slotProps={{ input: { id: index === 0 ? FIELD_IDS.trades : undefined } }}
                  />
                }
              />
            ))}
          </FormGroup>
          {tradesError && <FormHelperText id="artisan-trades-helper-text">{tradesError}</FormHelperText>}
        </FormControl>

        <TextField
          {...textProps('phone')}
          label="Téléphone"
          type="tel"
          autoComplete="tel"
          slotProps={{ htmlInput: { required: true, inputMode: 'tel', pattern: '0[1-9][0-9]{8}' } }}
        />
        <Stack direction="row" spacing={1}>
          <Button type="submit" variant="contained" disabled={save.isPending}>
            {artisan ? (save.isPending ? 'Enregistrement…' : 'Enregistrer') : save.isPending ? 'Ajout…' : 'Ajouter l’artisan'}
          </Button>
          {onCancel && <Button onClick={onCancel}>Annuler</Button>}
        </Stack>
      </Stack>
    </Box>
  )
}
