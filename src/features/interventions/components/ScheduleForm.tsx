import { useState, type SubmitEvent } from 'react'
import { ApiError } from '../../../shared/api/ApiError'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { Field } from '../../../shared/ui/Field'
import { useAvailableArtisans, useSchedule } from '../api'

interface Props {
  interventionId: string
  onClose: () => void
}

/** Planification dans la page de détail. Les artisans proposés sont ceux que l'API dit disponibles. */
export function ScheduleForm({ interventionId, onClose }: Props) {
  const [date, setDate] = useState('')
  const [artisanId, setArtisanId] = useState('')
  const available = useAvailableArtisans(interventionId, date)
  const schedule = useSchedule(interventionId)
  const fieldError = (field: string) => (schedule.error instanceof ApiError ? schedule.error.fieldError(field) : undefined)

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    schedule.mutate({ scheduledDate: date, artisanId: Number(artisanId) }, { onSuccess: onClose })
  }

  return (
    <section id="schedule-form" aria-labelledby="schedule-title" className="section schedule">
      <h2 id="schedule-title">Planifier l’intervention</h2>
      <form onSubmit={submit} className="form">
        {schedule.isError && <ErrorMessage error={schedule.error} />}
        <Field id="schedule-date" label="Date d’intervention" error={fieldError('scheduledDate')}>
          {(control) => (
            <input
              {...control}
              type="date"
              required
              autoFocus
              value={date}
              onChange={(e) => {
                setDate(e.target.value)
                setArtisanId('')
              }}
            />
          )}
        </Field>
        <Field id="schedule-artisan" label="Artisan disponible" error={fieldError('artisanId')}>
          {(control) => (
            <select
              {...control}
              required
              disabled={!available.isSuccess || available.data.length === 0}
              value={artisanId}
              onChange={(e) => { setArtisanId(e.target.value) }}
            >
              <option value="">
                {date === '' ? 'Choisissez d’abord une date' : available.isPending ? 'Recherche des artisans…' : 'Choisir un artisan'}
              </option>
              {available.data?.map((artisan) => (
                <option key={artisan.id} value={artisan.id}>
                  {artisan.name}
                </option>
              ))}
            </select>
          )}
        </Field>
        {available.isError && <ErrorMessage error={available.error} />}
        {available.isSuccess && available.data.length === 0 && (
          <p className="quiet">Aucun artisan disponible à cette date pour ce métier.</p>
        )}
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={schedule.isPending}>
            {schedule.isPending ? 'Planification…' : 'Confirmer la planification'}
          </button>
          <button type="button" className="btn btn-link" onClick={onClose}>
            Fermer
          </button>
        </div>
      </form>
    </section>
  )
}
