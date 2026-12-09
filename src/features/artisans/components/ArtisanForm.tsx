import { useState, type SubmitEvent } from 'react'
import { ApiError } from '../../../shared/api/ApiError'
import { TRADES } from '../../../shared/api/types'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { Field } from '../../../shared/ui/Field'
import { TRADE_LABELS } from '../../../shared/ui/labels'
import { useCreateArtisan } from '../api'
import type { NewArtisan } from '../types'

const EMPTY: NewArtisan = { name: '', trade: '', phone: '' }

/** Seule validation locale : `required`. Les règles (longueur, format du téléphone) sont celles de l'API. */
export function ArtisanForm() {
  const [form, setForm] = useState(EMPTY)
  const create = useCreateArtisan()
  const fieldError = (field: keyof NewArtisan) => (create.error instanceof ApiError ? create.error.fieldError(field) : undefined)
  const set = (field: keyof NewArtisan) => (event: { target: { value: string } }) => {
    setForm((current) => ({ ...current, [field]: event.target.value }))
  }

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    create.mutate(form, { onSuccess: () => { setForm(EMPTY) } })
  }

  return (
    <section aria-labelledby="new-artisan-title" className="section">
      <h2 id="new-artisan-title">Nouvel artisan</h2>
      <form onSubmit={submit} className="form form-inline">
        {create.isError && <ErrorMessage error={create.error} />}
        <Field id="artisan-name" label="Nom" error={fieldError('name')}>
          {(control) => <input {...control} type="text" required autoComplete="organization" value={form.name} onChange={set('name')} />}
        </Field>
        <Field id="artisan-trade" label="Métier" error={fieldError('trade')}>
          {(control) => (
            <select {...control} required value={form.trade} onChange={set('trade')}>
              <option value="">Choisir un métier</option>
              {TRADES.map((trade) => (
                <option key={trade} value={trade}>
                  {TRADE_LABELS[trade]}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field id="artisan-phone" label="Téléphone" error={fieldError('phone')}>
          {(control) => (
            <input {...control} type="tel" required autoComplete="tel" inputMode="tel" value={form.phone} onChange={set('phone')} />
          )}
        </Field>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={create.isPending}>
            {create.isPending ? 'Ajout…' : 'Ajouter l’artisan'}
          </button>
        </div>
      </form>
    </section>
  )
}
