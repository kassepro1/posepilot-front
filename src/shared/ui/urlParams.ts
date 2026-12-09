// Briques de liste blanche des paramètres d'URL, communes aux listes (interventions, clients).

export const Q_MAX_LENGTH = 100
const PAGE = /^\d{1,9}$/
export const POSITIVE_ID = /^[1-9]\d{0,17}$/

/** Texte de recherche sans les espaces des bords ; `undefined` s'il est vide ou trop long. */
export function normalizeQuery(value: string | null): string | undefined {
  const q = value?.trim()
  return q && q.length <= Q_MAX_LENGTH ? q : undefined
}

/** Page (entier ≥ 0) ; 0 sinon. */
export const readPage = (value: string | null) => (value !== null && PAGE.test(value) ? Number(value) : 0)
