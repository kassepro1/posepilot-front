import { describe, expect, it } from 'vitest'
import { validateArtisan } from './validation'

const valid = { name: 'Atelier Martin', trade: 'KITCHEN', phone: '0612345678' } as const

describe('validation locale d’un artisan (ergonomie, l’API tranche)', () => {
  it('AC-26 — un artisan valide ne porte aucune erreur ; le nom est mesuré sans les espaces des bords', () => {
    expect(validateArtisan(valid)).toEqual({})
    expect(validateArtisan({ ...valid, name: ' AB ' })).toEqual({})
    expect(validateArtisan({ ...valid, name: 'x'.repeat(100) })).toEqual({})
  })

  it('AC-26 — nom vide, d’un caractère ou trop long ; métier absent ; téléphone mal formé', () => {
    expect(validateArtisan({ name: '   ', trade: '', phone: '' })).toEqual({
      name: 'Le nom est obligatoire.',
      trade: 'Le métier est obligatoire.',
      phone: 'Le téléphone doit comporter 10 chiffres, sans espace.',
    })
    expect(validateArtisan({ ...valid, name: ' A ' }).name).toBe('Le nom fait de 2 à 100 caractères.')
    expect(validateArtisan({ ...valid, name: 'x'.repeat(101) }).name).toBe('Le nom fait de 2 à 100 caractères.')
    for (const phone of ['06 12 34 56 78', '1612345678', '0012345678', '061234567', '06123456789']) {
      expect(validateArtisan({ ...valid, phone }).phone).toBe('Le téléphone doit comporter 10 chiffres, sans espace.')
    }
  })
})
