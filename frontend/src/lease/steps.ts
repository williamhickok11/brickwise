import type { LeaseStepDef } from './types'

/** Shared wizard order. Packs customize validation/hints/clauses — not the step list shape. */
export const LEASE_STEPS: LeaseStepDef[] = [
  {
    id: 'tenant',
    title: 'Tenant',
    help: 'Confirm who will sign as tenant. Pre-filled from the resident record when available.',
  },
  {
    id: 'landlord',
    title: 'Landlord & contacts',
    help: 'Landlord identity plus required manager, service-of-process, and maintenance disclosures.',
  },
  {
    id: 'premises',
    title: 'Premises',
    help: 'Property address for the lease and year built (for lead disclosure).',
  },
  {
    id: 'term',
    title: 'Lease term',
    help: 'Start and end dates, plus nonrenewal notice timing.',
  },
  {
    id: 'rent',
    title: 'Rent',
    help: 'Monthly rent, due date, and rent-increase notice.',
  },
  {
    id: 'deposit',
    title: 'Security deposit',
    help: 'Whether a deposit is charged, amount, and bank location disclosure.',
  },
  {
    id: 'lateFees',
    title: 'Late fees',
    help: 'Grace period and late-fee percentage of rent past due.',
  },
  {
    id: 'utilities',
    title: 'Utilities',
    help: 'Who pays each utility or service.',
  },
  {
    id: 'petsSmoking',
    title: 'Pets & smoking',
    help: 'Pets policy and smoking rules for the dwelling.',
  },
  {
    id: 'insuranceMaintenance',
    title: 'Insurance & maintenance',
    help: 'Personal-property insurance disclosure, renters insurance, and repair requests.',
  },
  {
    id: 'entryNotices',
    title: 'Entry & notices',
    help: 'Entry notice, end-of-term showings, optional nonpayment waiver, and lead disclosure.',
  },
  {
    id: 'review',
    title: 'Review',
    help: 'Check everything before generating the printable lease.',
  },
  {
    id: 'document',
    title: 'Printable lease',
    help: 'Wet-signature lease document — print and sign in ink. No e-sign integration.',
  },
]
