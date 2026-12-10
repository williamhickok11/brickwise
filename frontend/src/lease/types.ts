/** Shared lease-builder answers. State packs may add validation/defaults/clauses on top. */

export type UtilityPayer = 'tenant' | 'landlord' | 'included' | 'n/a'

/** Fixed-length and periodic options for the term dropdown (asked first). */
export type LeaseTermType = 'month-to-month' | '3' | '6' | '12' | '24'

export interface LeaseAnswers {
  /** ISO state pack id, e.g. "TN" — content packs plug in here for future states. */
  statePackId: string

  // Term (step 1)
  termType: LeaseTermType
  startDate: string
  endDate: string
  nonrenewalNoticeDays: number

  // Landlord entity (step 2) — default display name "Bill", never hard-coded in templates
  landlordName: string

  // Residents (step 3)
  tenantName: string
  additionalOccupants: string

  // Premises (step 4)
  premisesAddress: string
  unitLabel: string
  yearBuilt: number | null

  // Rent + deposit + late fees (step 5)
  monthlyRent: number
  rentDueDay: number
  rentIncreaseNoticeDays: number
  chargesDeposit: boolean
  depositAmount: number
  lateFeeGraceDays: number
  lateFeePercentOfPastDue: number

  // Disclosures (step 6) — URLTA contacts, insurance, deposit bank, entry/waiver
  managerName: string
  managerAddress: string
  serviceAgentName: string
  serviceAgentAddress: string
  maintenanceContact: string
  depositBankLocation: string
  acknowledgeNoLandlordContentsInsurance: boolean
  requireRentersInsurance: boolean
  repairRequestProcedure: string
  entryNoticeHours: number
  allowEndOfTermShowings: boolean
  includeNonpaymentNoticeWaiver: boolean

  // Conditional lead step
  includeLeadDisclosure: boolean

  // House rules (step 7)
  utilityElectric: UtilityPayer
  utilityGas: UtilityPayer
  utilityWater: UtilityPayer
  utilityTrash: UtilityPayer
  utilityInternet: UtilityPayer
  petsAllowed: boolean
  petsDescription: string
  petFee: number
  smokingAllowed: boolean
  smokingNotes: string

  // Special conditions (step 8)
  specialConditions: string
}

export interface LeaseClauseSection {
  heading: string
  paragraphs: string[]
}

export type LeaseStepId =
  | 'term'
  | 'landlord'
  | 'residents'
  | 'premises'
  | 'rentDeposit'
  | 'disclosures'
  | 'lead'
  | 'houseRules'
  | 'stipulations'
  | 'review'
  | 'document'

export interface LeaseStepDef {
  id: LeaseStepId
  title: string
  /** Short help under the title; packs may override via hints. */
  help: string
  /**
   * When set, the step is only shown if this returns true for the current answers.
   * Used for lead disclosure (pre-1978 / unknown year).
   */
  when?: (answers: LeaseAnswers) => boolean
}

export const LEASE_TERM_OPTIONS: { label: string; value: LeaseTermType }[] = [
  { label: 'Month-to-month', value: 'month-to-month' },
  { label: '3 months', value: '3' },
  { label: '6 months', value: '6' },
  { label: '12 months', value: '12' },
  { label: '24 months', value: '24' },
]
