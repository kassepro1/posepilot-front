import type { Artisan, ArtisanAction, DocumentType, EngagementType, Requirement, Trade } from '../../shared/api/types'

/** Corps de E7 (et de E17 sans `version`). `Artisan` est dans shared/api/types.ts : il sert aux deux features. */
export interface ArtisanRequest {
  name: string
  trades: Trade[]
  phone: string
  engagementType: EngagementType
  /** `null` pour un `EMPLOYEE` (contrat §3.2). */
  siret: string | null
}

/** Saisie du formulaire d'artisan, avant normalisation. */
export interface ArtisanInput {
  name: string
  trades: Trade[]
  phone: string
  engagementType: EngagementType | ''
  siret: string
}

export interface ArtisanDocument {
  type: DocumentType
  reference: string
  /** `YYYY-MM-DD` ou `null`. */
  expiresOn: string | null
}

/** Contrat §2 `ArtisanProfile` (E16 à E22). */
export interface ArtisanProfile extends Artisan {
  version: number
  linked: boolean
  documents: ArtisanDocument[]
  missingRequirements: Requirement[]
  rejectionReason: string | null
  /** Actions permises à l'appelant : le front n'en déduit aucune. */
  allowedActions: ArtisanAction[]
}

/** Réponse de E23 : affichée une seule fois, jamais mise en cache ni stockée. */
export interface Invitation {
  invitationCode: string
  expiresAt: string
}

/** Saisie d'une pièce (E18). */
export interface DocumentInput {
  type: DocumentType | ''
  reference: string
  expiresOn: string
}
