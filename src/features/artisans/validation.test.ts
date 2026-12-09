import { describe, expect, it } from 'vitest'
import type { ArtisanInput } from './types'
import { isValidSiret, normalizeSiret, toArtisanRequest, validateArtisan, validateClaim, validateDocument, validateRejection } from './validation'

const valid: ArtisanInput = { name: 'Atelier Martin', trades: ['KITCHEN'], phone: '0612345678', engagementType: 'EMPLOYEE', siret: '' }
const selfEmployed: ArtisanInput = { ...valid, engagementType: 'SELF_EMPLOYED', siret: '81234567600017' }

describe('validation locale d’un artisan (ergonomie, l’API tranche)', () => {
  it('AC-26 — un artisan valide ne porte aucune erreur ; le nom est mesuré sans les espaces des bords', () => {
    expect(validateArtisan(valid)).toEqual({})
    expect(validateArtisan({ ...valid, name: ' AB ' })).toEqual({})
    expect(validateArtisan({ ...valid, name: 'x'.repeat(100) })).toEqual({})
  })

  it('AC-26 — nom vide, d’un caractère ou trop long ; métier absent ; téléphone mal formé', () => {
    expect(validateArtisan({ ...valid, name: '   ', trades: [], phone: '' })).toEqual({
      name: 'Le nom est obligatoire.',
      trades: 'Choisissez au moins un métier.',
      phone: 'Le téléphone doit comporter 10 chiffres, sans espace.',
    })
    expect(validateArtisan({ ...valid, name: ' A ' }).name).toBe('Le nom fait de 2 à 100 caractères.')
    expect(validateArtisan({ ...valid, name: 'x'.repeat(101) }).name).toBe('Le nom fait de 2 à 100 caractères.')
    for (const phone of ['06 12 34 56 78', '1612345678', '0012345678', '061234567', '06123456789']) {
      expect(validateArtisan({ ...valid, phone }).phone).toBe('Le téléphone doit comporter 10 chiffres, sans espace.')
    }
  })
})

describe('SIRET : aide à la saisie (contrat §6.6), l’API reste l’autorité', () => {
  it.each([
    ['81234567600017', true],
    ['79865432300012', true],
    ['81234567600018', false], // clé fausse (exemple du contrat)
    ['8123456760001', false], // 13 chiffres
    ['812345676000170', false], // 15 chiffres
    ['8123456760001A', false],
    ['', false],
  ])('AC-49 — isValidSiret(%s) = %s', (siret, expected) => {
    expect(isValidSiret(siret)).toBe(expected)
  })

  it('AC-49 — les espaces saisis sont retirés avant contrôle et envoi', () => {
    expect(normalizeSiret(' 812 345 676 00017 ')).toBe('81234567600017')
    expect(validateArtisan({ ...selfEmployed, siret: '812 345 676 00017' })).toEqual({})
  })

  it('AC-49 — auto-entrepreneur : SIRET vide, de 13 chiffres, avec des lettres ou de clé fausse → message sur le champ siret', () => {
    expect(validateArtisan({ ...selfEmployed, siret: '  ' }).siret).toBe('Le SIRET est obligatoire pour un auto-entrepreneur.')
    expect(validateArtisan({ ...selfEmployed, siret: '8123456760001' }).siret).toBe('Le SIRET comporte 14 chiffres.')
    expect(validateArtisan({ ...selfEmployed, siret: '8123456760001A' }).siret).toBe('Le SIRET comporte 14 chiffres.')
    expect(validateArtisan({ ...selfEmployed, siret: '81234567600018' }).siret).toBe('Ce SIRET n’est pas valide : la clé de contrôle ne correspond pas.')
  })

  it('AC-49 — employé : le SIRET saisi n’est ni contrôlé ni envoyé (siret null) ; type d’engagement obligatoire', () => {
    expect(validateArtisan({ ...valid, siret: '123' })).toEqual({})
    expect(validateArtisan({ ...valid, engagementType: '' }).engagementType).toBe('Choisissez le type d’engagement.')
    expect(toArtisanRequest({ ...valid, siret: '81234567600017' })).toEqual({
      name: 'Atelier Martin', trades: ['KITCHEN'], phone: '0612345678', engagementType: 'EMPLOYEE', siret: null,
    })
    expect(toArtisanRequest({ ...selfEmployed, siret: '812 345 676 00017' }).siret).toBe('81234567600017')
  })
})

describe('motif de refus, pièce, code d’invitation', () => {
  it('AC-52 — motif obligatoire, de 10 à 500 caractères sans les espaces des bords', () => {
    expect(validateRejection('   ')).toBe('Le motif est obligatoire.')
    expect(validateRejection('  trop bref ')).toBe('Le motif fait de 10 à 500 caractères.')
    expect(validateRejection('x'.repeat(501))).toBe('Le motif fait de 10 à 500 caractères.')
    expect(validateRejection(' Attestation expirée. ')).toBeUndefined()
    expect(validateRejection('x'.repeat(500))).toBeUndefined()
  })

  it('AC-54 — pièce : type et référence (1 à 100) obligatoires ; expiration obligatoire et future pour une assurance seulement', () => {
    const today = '2026-12-09'
    expect(validateDocument({ type: '', reference: ' ', expiresOn: '' }, today)).toEqual({
      type: 'Choisissez le type de pièce.',
      reference: 'La référence est obligatoire.',
    })
    expect(validateDocument({ type: 'KBIS', reference: 'x'.repeat(101), expiresOn: '' }, today).reference).toBe('La référence fait 100 caractères au plus.')
    expect(validateDocument({ type: 'KBIS', reference: 'RCS Lyon 812 345 676', expiresOn: '' }, today)).toEqual({})
    for (const type of ['DECENNIAL_INSURANCE', 'PROFESSIONAL_LIABILITY'] as const) {
      expect(validateDocument({ type, reference: 'AXA-1', expiresOn: '' }, today).expiresOn).toBe('La date d’expiration est obligatoire pour une assurance.')
      expect(validateDocument({ type, reference: 'AXA-1', expiresOn: today }, today).expiresOn).toBe('La date d’expiration doit être postérieure à aujourd’hui.')
      expect(validateDocument({ type, reference: 'AXA-1', expiresOn: '2026-12-10' }, today)).toEqual({})
    }
  })

  it('AC-53 — code d’invitation obligatoire', () => {
    expect(validateClaim('  ')).toBe('Saisissez le code d’invitation.')
    expect(validateClaim('Q7M2-K9XD')).toBeUndefined()
  })
})
