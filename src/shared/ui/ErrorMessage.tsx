import { ApiError, GENERIC_ERROR } from '../api/ApiError'

/** Affiche le `detail` de l'API tel quel, sinon un message générique : jamais une trace brute. */
export function ErrorMessage({ error }: { error: unknown }) {
  return (
    <p role="alert" className="alert">
      {error instanceof ApiError ? error.detail : GENERIC_ERROR}
    </p>
  )
}
