// Validation locale : ergonomie seulement (formats de E13 et E15, contrat §3.3). L'API reste l'autorité.
import type { CustomerInput } from './types'

export type CustomerErrors = Partial<Record<keyof CustomerInput, string>>

const PHONE = /^0[1-9][0-9]{8}$/
/** Un `@`, un point après, pas d'espace : volontairement plus lâche que l'API, qui tranche (plan §3). */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@.]+$/

export function validateCustomer(customer: CustomerInput): CustomerErrors {
  const errors: CustomerErrors = {}
  const name = customer.name.trim()
  if (!name) errors.name = 'Le nom est obligatoire.'
  else if (name.length < 2 || name.length > 120) errors.name = 'Le nom fait de 2 à 120 caractères.'
  const email = customer.email.trim()
  if (!email) errors.email = 'L’e-mail est obligatoire.'
  else if (email.length > 254 || !EMAIL.test(email)) errors.email = 'Saisissez une adresse e-mail valide.'
  if (!PHONE.test(customer.phone)) errors.phone = 'Le téléphone doit comporter 10 chiffres, sans espace.'
  const address = customer.address.trim()
  if (!address) errors.address = 'L’adresse est obligatoire.'
  else if (address.length < 5 || address.length > 255) errors.address = 'L’adresse fait de 5 à 255 caractères.'
  return errors
}
