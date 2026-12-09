import { ApiError, NETWORK_ERROR } from './ApiError'
import { getAccessToken, sessionLost } from '../auth/session'
import type { ProblemDetail } from './types'

// Seul fichier du dépôt qui appelle fetch. URL toujours relative : /api/v1/...
// Joint le jeton d'accès courant (en mémoire) ; un `401` ferme la session et n'est jamais rejoué.

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'

interface Options {
  /** La requête part même si la page se ferme (libération d'un hold). */
  keepalive?: boolean
}

async function request<T>(method: Method, path: string, body?: unknown, options: Options = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const token = getAccessToken()
  if (token !== null) headers.Authorization = `Bearer ${token}`
  let response: Response
  try {
    response = await fetch(path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      keepalive: options.keepalive,
    })
  } catch {
    throw new ApiError(0, undefined, NETWORK_ERROR)
  }
  if (response.status === 401) sessionLost()
  if (!response.ok) throw new ApiError(response.status, await readProblem(response))
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

/** Le ProblemDetail de la réponse, ou undefined si le corps n'en est pas un (HTML d'un proxy, vide...). */
async function readProblem(response: Response): Promise<ProblemDetail | undefined> {
  try {
    const body: unknown = await response.json()
    return isProblem(body) ? body : undefined
  } catch {
    return undefined
  }
}

function isProblem(body: unknown): body is ProblemDetail {
  return typeof body === 'object' && body !== null && typeof (body as { detail?: unknown }).detail === 'string'
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body: unknown) => request<T>('POST', path, body),
  put: <T>(path: string, body: unknown) => request<T>('PUT', path, body),
  /** Réponse `204` sans corps (par défaut), ou `200` avec un corps `T` (E19, spec 006). */
  delete: <T = undefined>(path: string, options?: Options) => request<T>('DELETE', path, undefined, options),
}
