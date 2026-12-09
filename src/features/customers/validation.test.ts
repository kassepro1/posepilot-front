import { describe, expect, it } from 'vitest'
import { validateCustomer } from './validation'

const valid = { name: 'Mme Durand', email: 'durand@example.org', phone: '0611223344', address: '12 rue des Lilas, 69003 Lyon' }

describe('validation locale d’un client (ergonomie, l’API tranche)', () => {
  it('AC-44 — un client valide ne porte aucune erreur ; nom et adresse mesurés sans les espaces des bords', () => {
    expect(validateCustomer(valid)).toEqual({})
    expect(validateCustomer({ ...valid, name: ' AB ', address: '  12 ru ' })).toEqual({})
    expect(validateCustomer({ ...valid, name: 'x'.repeat(120), address: 'x'.repeat(255) })).toEqual({})
    expect(validateCustomer({ ...valid, email: `${'x'.repeat(240)}@example.org` })).toEqual({})
  })

  it('AC-44 — nom d’un caractère, e-mail sans @, téléphone de 9 chiffres, adresse de 4 caractères : un message par champ', () => {
    expect(validateCustomer({ name: ' A ', email: 'durand.example.org', phone: '061122334', address: '12 r' })).toEqual({
      name: 'Le nom fait de 2 à 120 caractères.',
      email: 'Saisissez une adresse e-mail valide.',
      phone: 'Le téléphone doit comporter 10 chiffres, sans espace.',
      address: 'L’adresse fait de 5 à 255 caractères.',
    })
  })

  it('AC-44 — champs vides : obligatoires ; bornes hautes dépassées', () => {
    expect(validateCustomer({ name: '  ', email: '', phone: '', address: '' })).toEqual({
      name: 'Le nom est obligatoire.',
      email: 'L’e-mail est obligatoire.',
      phone: 'Le téléphone doit comporter 10 chiffres, sans espace.',
      address: 'L’adresse est obligatoire.',
    })
    expect(validateCustomer({ ...valid, name: 'x'.repeat(121) }).name).toBe('Le nom fait de 2 à 120 caractères.')
    expect(validateCustomer({ ...valid, address: 'x'.repeat(256) }).address).toBe('L’adresse fait de 5 à 255 caractères.')
    expect(validateCustomer({ ...valid, email: `${'x'.repeat(243)}@example.org` }).email).toBe('Saisissez une adresse e-mail valide.')
    for (const email of ['durand@', '@example.org', 'durand@example', 'du rand@example.org', 'durand@example.']) {
      expect(validateCustomer({ ...valid, email }).email, email).toBe('Saisissez une adresse e-mail valide.')
    }
    for (const phone of ['06 11 22 33 44', '1611223344', '0011223344', '06112233445']) {
      expect(validateCustomer({ ...valid, phone }).phone, phone).toBe('Le téléphone doit comporter 10 chiffres, sans espace.')
    }
  })
})
