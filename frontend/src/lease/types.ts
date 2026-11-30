/** Shared lease-builder answers. State packs may add validation/defaults/clauses on top. */

export type UtilityPayer = 'tenant' | 'landlord' | 'included' | 'n/a'

export interface LeaseAnswers {
  /** ISO state pack id, e.g. "TN" — content packs plug in here for future states. */
  statePackId: string

  // Parties
  tenantName: string
  additionalOccupants: string
  landlordName: string
  managerName: string
  managerAddress: string
  serviceAgentName: string
  serviceAgentAddress: string
  maintenanceContact: string

  // Premises
  premisesAddress: string
  unitLabel: string
  yearBuilt: number | null

  // Term
  startDate: string
  endDate: string
  nonrenewalNoticeDays: number

  // Rent
  monthlyRent: number
  rentDueDay: number
  rentIncreaseNoticeDays: number

  // Deposit
  chargesDeposit: boolean
  depositAmount: number
  depositBankLocation: string

  // Late fees
  lateFeeGraceDays: number
  lateFeePercentOfPastDue: number

  // Utilities
  utilityElectric: UtilityPayer
  utilityGas: UtilityPayer
  utilityWater: UtilityPayer
  utilityTrash: UtilityPayer
  utilityInternet: UtilityPayer

  // Pets / smoking
  petsAllowed: boolean
  petsDescription: string
  petFee: number
  smokingAllowed: boolean
  smokingNotes: string

  // Insurance / maintenance
  acknowledgeNoLandlordContentsInsurance: boolean
  requireRentersInsurance: boolean
  repairRequestProcedure: string

  // Entry / notices
  entryNoticeHours: number
  allowEndOfTermShowings: boolean
  includeNonpaymentNoticeWaiver: boolean
  includeLeadDisclosure: boolean
}

export interface LeaseClauseSection {
  heading: string
  paragraphs: string[]
}

export type LeaseStepId =
  | 'tenant'
  | 'landlord'
  | 'premises'
  | 'term'
  | 'rent'
  | 'deposit'
  | 'lateFees'
  | 'utilities'
  | 'petsSmoking'
  | 'insuranceMaintenance'
  | 'entryNotices'
  | 'review'
  | 'document'

export interface LeaseStepDef {
  id: LeaseStepId
  title: string
  /** Short help under the title; packs may override via hints. */
  help: string
}
