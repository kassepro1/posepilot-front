// Validation locale : ergonomie seulement (formats de E7, contrat §3). L'API reste l'autorité.
import type { NewArtisan } from './types'

export type ArtisanErrors = Partial<Record<keyof NewArtisan, string>>

const PHONE = /^0[1-9][0-9]{8}$/

export function validateArtisan(artisan: NewArtisan): ArtisanErrors {
  const errors: ArtisanErrors = {}
  const name = artisan.name.trim()
  if (!name) errors.name = 'Le nom est obligatoire.'
  else if (name.length < 2 || name.length > 100) errors.name = 'Le nom fait de 2 à 100 caractères.'
  if (!artisan.trade) errors.trade = 'Le métier est obligatoire.'
  if (!PHONE.test(artisan.phone)) errors.phone = 'Le téléphone doit comporter 10 chiffres, sans espace.'
  return errors
}
