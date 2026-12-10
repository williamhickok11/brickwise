import type { LeaseAnswers, LeaseStepDef } from './types'

/** Condensed wizard order from TENNESSEE_LEASE_REQUIREMENTS.md + planning call. */
export const LEASE_STEPS: LeaseStepDef[] = [
  {
    id: 'term',
    title: 'Lease term',
    help: 'Choose the term length first. Start date sets the calendar; fixed terms get an end date automatically.',
  },
  {
    id: 'landlord',
    title: 'Landlord',
    help: 'Landlord or entity name on the lease. Defaults to Bill — change anytime; never hard-coded in the PDF.',
  },
  {
    id: 'residents',
    title: 'Residents',
    help: 'Who signs and lives here. Pre-filled from the unit when available; add more residents on this step.',
  },
  {
    id: 'premises',
    title: 'Property & unit',
    help: 'Premises address and optional unit. Year built drives the lead-paint step.',
  },
  {
    id: 'rentDeposit',
    title: 'Rent & deposit',
    help: 'Monthly rent, due day, late fees (5-day grace, ≤10% of past due), and security deposit amount.',
  },
  {
    id: 'disclosures',
    title: 'Disclosures',
    help: 'URLTA manager/service/maintenance contacts, deposit bank location, insurance notice, entry, and optional waiver.',
  },
  {
    id: 'lead',
    title: 'Lead-based paint',
    help: 'Federal lead disclosure for housing built before 1978 (or when year built is unknown).',
    when: (a: LeaseAnswers) => a.yearBuilt === null || a.yearBuilt < 1978,
  },
  {
    id: 'houseRules',
    title: 'House rules',
    help: 'Utilities, pets, and smoking.',
  },
  {
    id: 'stipulations',
    title: 'Special conditions & stipulations',
    help: 'Free-form extras: quiet hours, parking, storage, custom pet rules, and anything else you want in the lease.',
  },
  {
    id: 'review',
    title: 'Review',
    help: 'Check everything before generating the printable lease PDF.',
  },
  {
    id: 'document',
    title: 'Printable lease',
    help: 'Wet-signature lease — print and sign in ink. PDF is the record for now; no e-sign yet.',
  },
]

/** Steps visible for the current answers (skips conditional steps that do not apply). */
export function visibleLeaseSteps(answers: LeaseAnswers): LeaseStepDef[] {
  return LEASE_STEPS.filter((step) => (step.when ? step.when(answers) : true))
}
