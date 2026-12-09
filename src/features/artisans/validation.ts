// Validation locale : ergonomie seulement (formats de E7, E17, E18, E22, E24 ; contrat §3.2, §6.6).
// L'API reste l'autorité : une saisie acceptée ici peut être refusée, et ce refus s'affiche.
import type { DocumentType } from '../../shared/api/types'
import type { ArtisanInput, ArtisanRequest, DocumentInput } from './types'

export type ArtisanErrors = Partial<Record<keyof ArtisanInput, string>>
export type DocumentErrors = Partial<Record<keyof DocumentInput, string>>

const PHONE = /^0[1-9][0-9]{8}$/
const FOURTEEN_DIGITS = /^\d{14}$/
/** Pièces dont la date d'expiration est obligatoire (contrat §3.2, E18). */
const EXPIRY_REQUIRED: readonly DocumentType[] = ['DECENNIAL_INSURANCE', 'PROFESSIONAL_LIABILITY']

/** Les espaces saisis (« 812 345 676 00017 ») sont retirés avant contrôle et envoi. */
export const normalizeSiret = (siret: string) => siret.replace(/\s+/g, '')

/** 14 chiffres et clé de Luhn (contrat §6.6) : en partant de la droite, un chiffre sur deux est doublé. */
export function isValidSiret(siret: string): boolean {
  if (!FOURTEEN_DIGITS.test(siret)) return false
  let sum = 0
  for (let i = 0; i < 14; i++) {
    let digit = Number(siret[13 - i])
    if (i % 2 === 1) digit = digit * 2 > 9 ? digit * 2 - 9 : digit * 2
    sum += digit
  }
  return sum % 10 === 0
}

function siretError(siret: string): string | undefined {
  if (!siret) return 'Le SIRET est obligatoire pour un auto-entrepreneur.'
  if (!FOURTEEN_DIGITS.test(siret)) return 'Le SIRET comporte 14 chiffres.'
  if (!isValidSiret(siret)) return 'Ce SIRET n’est pas valide : la clé de contrôle ne correspond pas.'
  return undefined
}

export function validateArtisan(artisan: ArtisanInput): ArtisanErrors {
  const errors: ArtisanErrors = {}
  const name = artisan.name.trim()
  if (!name) errors.name = 'Le nom est obligatoire.'
  else if (name.length < 2 || name.length > 100) errors.name = 'Le nom fait de 2 à 100 caractères.'
  if (artisan.trades.length === 0) errors.trades = 'Choisissez au moins un métier.'
  if (!PHONE.test(artisan.phone)) errors.phone = 'Le téléphone doit comporter 10 chiffres, sans espace.'
  if (!artisan.engagementType) errors.engagementType = 'Choisissez le type d’engagement.'
  // Le champ SIRET n'existe que pour un auto-entrepreneur : ergonomie, la règle type ↔ SIRET est celle de l'API.
  const siret = artisan.engagementType === 'SELF_EMPLOYED' ? siretError(normalizeSiret(artisan.siret)) : undefined
  if (siret) errors.siret = siret
  return errors
}

/** Corps de E7 / E17 : SIRET sans espaces pour un auto-entrepreneur, `null` sinon. À n'appeler que sur une saisie valide. */
export function toArtisanRequest({ name, trades, phone, engagementType, siret }: ArtisanInput): ArtisanRequest {
  const type = engagementType || 'EMPLOYEE'
  return { name, trades, phone, engagementType: type, siret: type === 'SELF_EMPLOYED' ? normalizeSiret(siret) : null }
}

/** Motif de E22 : 10 à 500 caractères sans les espaces des bords. */
export function validateRejection(reason: string): string | undefined {
  const text = reason.trim()
  if (!text) return 'Le motif est obligatoire.'
  if (text.length < 10 || text.length > 500) return 'Le motif fait de 10 à 500 caractères.'
  return undefined
}

/** Pièce de E18. `today` : date locale `YYYY-MM-DD` (l'API tranche avec la sienne). */
export function validateDocument({ type, reference, expiresOn }: DocumentInput, today: string): DocumentErrors {
  const errors: DocumentErrors = {}
  if (!type) errors.type = 'Choisissez le type de pièce.'
  const text = reference.trim()
  if (!text) errors.reference = 'La référence est obligatoire.'
  else if (text.length > 100) errors.reference = 'La référence fait 100 caractères au plus.'
  if (type && EXPIRY_REQUIRED.includes(type)) {
    if (!expiresOn) errors.expiresOn = 'La date d’expiration est obligatoire pour une assurance.'
    else if (expiresOn <= today) errors.expiresOn = 'La date d’expiration doit être postérieure à aujourd’hui.'
  }
  return errors
}

/** Code de E24 : seulement présent ; l'API dit s'il est valable. */
export const validateClaim = (code: string): string | undefined => (code.trim() ? undefined : 'Saisissez le code d’invitation.')
