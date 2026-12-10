import { vi } from 'vitest'

type Reply = Response | (() => Response | Promise<Response>)

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': status >= 400 ? 'application/problem+json' : 'application/json' },
  })

export interface Call {
  method: string
  path: string
  search: URLSearchParams
  body: unknown
  /** En-tête `Authorization` envoyé, ou `null`. */
  authorization: string | null
}

let me: unknown = null

/** Réponse de `GET /api/v1/me` servie par défaut par `mockApi` (posée par `renderAt`). */
export function replyMe(body: unknown) {
  me = body
}

class Sequence {
  readonly replies: unknown[]
  constructor(replies: unknown[]) {
    this.replies = replies
  }
}

/** Une réponse par appel successif ; la dernière se répète. */
export const sequence = (...replies: unknown[]) => new Sequence(replies)

/**
 * Remplace fetch. Les réponses sont indexées par « MÉTHODE /chemin » (sans la requête).
 * Une valeur est un corps JSON 200, une Response, une fonction qui en rend une, ou une `sequence`.
 * Un appel non prévu fait échouer le test. `GET /api/v1/me` répond par défaut le `Me` de `renderAt`,
 * `GET /api/v1/notifications/unread-count` `{ count: 0 }`.
 */
export function mockApi(overrides: Record<string, unknown>) {
  // Spec 009 : la barre de toute session interroge E37 ; par défaut aucune non lue.
  const routes: Record<string, unknown> = { 'GET /api/v1/me': () => json(me), 'GET /api/v1/notifications/unread-count': { count: 0 }, ...overrides }
  const calls: Call[] = []
  const counters = new Map<string, number>()
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string, init: RequestInit = {}) => {
      const url = new URL(input, 'http://localhost')
      const method = init.method ?? 'GET'
      const key = `${method} ${url.pathname}`
      calls.push({ method, path: url.pathname, search: url.searchParams, body: typeof init.body === 'string' ? (JSON.parse(init.body) as unknown) : undefined, authorization: new Headers(init.headers).get('Authorization') })
      if (!(key in routes)) throw new Error(`Appel non simulé : ${key}`)
      const route = routes[key]
      const n = counters.get(key) ?? 0
      counters.set(key, n + 1)
      const reply = route instanceof Sequence ? route.replies[Math.min(n, route.replies.length - 1)] : route
      return toResponse(reply as Reply | object)
    }),
  )
  return {
    calls,
    /** Les appels faits à « MÉTHODE /chemin ». */
    to: (key: string) => calls.filter((c) => `${c.method} ${c.path}` === key),
  }
}

async function toResponse(reply: Reply | object): Promise<Response> {
  if (reply instanceof Response) return reply.clone()
  if (typeof reply === 'function') return (reply as () => Response | Promise<Response>)()
  return json(reply)
}
