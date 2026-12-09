import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState, type SubmitEvent } from 'react'
import { ApiError } from '../../../shared/api/ApiError'
import type { DocumentType } from '../../../shared/api/types'
import { Absent } from '../../../shared/ui/Absent'
import { EmptyState } from '../../../shared/ui/EmptyState'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { formatDate } from '../../../shared/ui/format'
import { DOCUMENT_TYPE_LABELS, DOCUMENT_TYPES_BY_ENGAGEMENT, REQUIREMENT_LABELS } from '../../../shared/ui/labels'
import { StaleVersionNotice } from '../../../shared/ui/StaleVersionNotice'
import { isStaleVersion, STALE_PROFILE, useReloadArtisanProfile, useRemoveDocument, useSaveDocument } from '../api'
import { localToday } from '../../../shared/ui/today'
import type { ArtisanProfile, DocumentInput } from '../types'
import { validateDocument, type DocumentErrors } from '../validation'

const FIELD_IDS: Record<keyof DocumentInput, string> = { type: 'document-type', reference: 'document-reference', expiresOn: 'document-expires-on' }
const EMPTY: DocumentInput = { type: '', reference: '', expiresOn: '' }

interface Props {
  id: string
  profile: ArtisanProfile
  /** Une écriture sur la fiche est en cours : actions désactivées. */
  busy: boolean
}

/**
 * Pièces du dossier : ce qui manque (`missingRequirements`, calculé par l'API), les pièces déclarées
 * (métadonnées seulement, aucun fichier) et, si `allowedActions` contient `EDIT`, leur saisie (E18, E19).
 */
export function DocumentsSection({ id, profile, busy }: Props) {
  const editable = profile.allowedActions.includes('EDIT')
  const remove = useRemoveDocument(id)
  const reload = useReloadArtisanProfile(id)

  return (
    <Box component="section" aria-labelledby="documents-title">
      <Typography variant="h2" id="documents-title">Pièces</Typography>
      {profile.missingRequirements.length > 0 ? (
        <Box sx={{ mb: 3 }}>
          <Typography sx={{ fontWeight: 500 }}>Pour soumettre le dossier, il manque :</Typography>
          <Box component="ul" aria-label="Ce qui manque au dossier" sx={{ m: 0, mt: 0.5, pl: 2.5 }}>
            {profile.missingRequirements.map((requirement) => <li key={requirement}>{REQUIREMENT_LABELS[requirement]}</li>)}
          </Box>
        </Box>
      ) : (
        <Typography sx={{ color: 'text.secondary', mb: 3 }}>Le dossier est complet.</Typography>
      )}

      {isStaleVersion(remove.error) ? (
        <StaleVersionNotice onReload={() => { remove.reset(); void reload() }}>{STALE_PROFILE}</StaleVersionNotice>
      ) : (
        remove.isError && <ErrorMessage error={remove.error} />
      )}
      {profile.documents.length === 0 ? (
        <EmptyState>Aucune pièce déclarée.</EmptyState>
      ) : (
        <TableContainer sx={{ mb: 4 }}>
          <Table size="small" aria-label="Pièces déclarées">
            <TableHead>
              <TableRow>
                <TableCell>Type</TableCell>
                <TableCell>Référence</TableCell>
                <TableCell>Expire le</TableCell>
                {editable && <TableCell />}
              </TableRow>
            </TableHead>
            <TableBody>
              {profile.documents.map((document) => (
                <TableRow key={document.type}>
                  <TableCell>{DOCUMENT_TYPE_LABELS[document.type]}</TableCell>
                  <TableCell>{document.reference}</TableCell>
                  <TableCell className="num">{document.expiresOn ? formatDate(document.expiresOn) : <Absent />}</TableCell>
                  {editable && (
                    <TableCell align="right">
                      <Button
                        size="small"
                        disabled={busy}
                        aria-label={`Retirer ${DOCUMENT_TYPE_LABELS[document.type]}`}
                        onClick={() => { if (!busy) remove.mutate({ type: document.type, version: profile.version }) }}
                      >
                        Retirer
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      {editable && <DocumentForm id={id} profile={profile} busy={busy} />}
    </Box>
  )
}

/** Déclarer (ou remplacer) une pièce : type proposé selon le type d'engagement (présentation, plan §2). */
function DocumentForm({ id, profile, busy }: Props) {
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState<DocumentErrors>({})
  const save = useSaveDocument(id)
  const reload = useReloadArtisanProfile(id)
  const serverError = save.error instanceof ApiError ? save.error : undefined
  const fieldError = (field: keyof DocumentInput) => errors[field] ?? serverError?.fieldError(field)
  const fieldProps = (field: keyof DocumentInput) => ({
    id: FIELD_IDS[field],
    value: form[field],
    onChange: (event: { target: { value: string } }) => {
      setForm((current) => ({ ...current, [field]: event.target.value }))
      setErrors((current) => ({ ...current, [field]: undefined }))
    },
    error: Boolean(fieldError(field)),
    helperText: fieldError(field),
  })

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return // anti double soumission
    const found = validateDocument(form, localToday())
    setErrors(found)
    const firstInvalid = (Object.keys(FIELD_IDS) as (keyof DocumentInput)[]).find((field) => found[field])
    if (firstInvalid || !form.type) {
      if (firstInvalid) document.getElementById(FIELD_IDS[firstInvalid])?.focus()
      return
    }
    save.mutate(
      { type: form.type, reference: form.reference.trim(), expiresOn: form.expiresOn || null, version: profile.version },
      { onSuccess: () => { setForm(EMPTY) } },
    )
  }

  return (
    <Box component="form" aria-labelledby="document-form-title" sx={{ mt: 3 }} onSubmit={submit} noValidate>
      <Typography component="h3" id="document-form-title" sx={{ fontWeight: 600, mb: 1.5 }}>Déclarer une pièce</Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
        Indiquez la référence du document et sa date de fin de validité ; présentez l’original au magasin. Une pièce déjà déclarée est remplacée.
      </Typography>
      {isStaleVersion(save.error) ? (
        <StaleVersionNotice onReload={() => { save.reset(); void reload() }}>{STALE_PROFILE}</StaleVersionNotice>
      ) : (
        save.isError && <ErrorMessage error={save.error} />
      )}
      <Box sx={{ display: 'grid', gap: 2, alignItems: 'start', gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1.4fr) minmax(0, 1.2fr) minmax(0, 1fr) auto' } }}>
        <TextField {...fieldProps('type')} select label="Type de pièce" slotProps={{ htmlInput: { required: true } }}>
          <option value="">Choisir une pièce</option>
          {DOCUMENT_TYPES_BY_ENGAGEMENT[profile.engagementType].map((type: DocumentType) => (
            <option key={type} value={type}>{DOCUMENT_TYPE_LABELS[type]}</option>
          ))}
        </TextField>
        <TextField {...fieldProps('reference')} label="Référence" autoComplete="off" slotProps={{ htmlInput: { required: true, maxLength: 100 } }} />
        <TextField {...fieldProps('expiresOn')} label="Date d’expiration" type="date" helperText={fieldError('expiresOn') ?? 'Obligatoire pour une assurance.'} />
        <Button type="submit" variant="outlined" disabled={busy} sx={{ mt: { md: 0.25 } }}>
          {save.isPending ? 'Enregistrement…' : 'Enregistrer la pièce'}
        </Button>
      </Box>
    </Box>
  )
}
