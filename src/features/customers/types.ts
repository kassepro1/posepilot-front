/** Corps de E13 et E15 (les quatre champs sont obligatoires). `Customer` est dans shared/api/types.ts. */
export interface CustomerInput {
  name: string
  email: string
  phone: string
  address: string
}

/** Recherche et page de la liste, telles que lues dans l'URL (déjà validées). */
export interface CustomerListParams {
  q?: string
  page: number
}
