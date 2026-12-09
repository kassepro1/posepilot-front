import type { ReactNode } from 'react'

export interface ControlProps {
  id: string
  'aria-invalid': boolean
  'aria-describedby': string | undefined
}

interface FieldProps {
  id: string
  label: string
  error?: string
  /** Reçoit les attributs à poser sur le champ (id, liaison au message d'erreur). */
  children: (control: ControlProps) => ReactNode
}

/** Libellé au-dessus du champ, message d'erreur dessous, reliés pour les lecteurs d'écran. */
export function Field({ id, label, error, children }: FieldProps) {
  const errorId = `${id}-error`
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': error ? errorId : undefined })}
      {error && (
        <p id={errorId} className="field-error">
          {error}
        </p>
      )}
    </div>
  )
}
