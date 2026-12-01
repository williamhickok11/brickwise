import type { LeaseAnswers, LeaseClauseSection, LeaseStepId } from '../types'
import type { StatePack } from './types'

function money(n: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(n || 0)
}

function utilityLine(label: string, payer: string): string {
  const map: Record<string, string> = {
    tenant: 'Tenant',
    landlord: 'Landlord',
    included: 'Included in rent (Landlord)',
    'n/a': 'Not applicable',
  }
  return `${label}: ${map[payer] ?? payer}`
}

function required(value: string, label: string): string | null {
  if (!value.trim()) return `${label} is required.`
  return null
}

const TN_GOVERNING_LAW =
  'This Agreement is governed by the Tennessee Uniform Residential Landlord and Tenant Act (URLTA), Tenn. Code Ann. Title 66, Chapter 28, as applicable in Davidson County, and by applicable Metro Nashville ordinances to the extent enforceable. Nothing in this Agreement waives rights or remedies under URLTA.'

export const tennesseePack: StatePack = {
  id: 'TN',
  label: 'Tennessee (Davidson County / Metro Nashville — URLTA)',
  governingLawSummary: TN_GOVERNING_LAW,

  defaults: {
    statePackId: 'TN',
    lateFeeGraceDays: 5,
    lateFeePercentOfPastDue: 10,
    nonrenewalNoticeDays: 60,
    rentIncreaseNoticeDays: 90,
    rentDueDay: 1,
    entryNoticeHours: 24,
    allowEndOfTermShowings: true,
    chargesDeposit: true,
    petsAllowed: false,
    smokingAllowed: false,
    acknowledgeNoLandlordContentsInsurance: false,
    requireRentersInsurance: true,
    includeNonpaymentNoticeWaiver: false,
    includeLeadDisclosure: false,
    repairRequestProcedure:
      'Tenant shall promptly report needed repairs to the disclosed maintenance phone, email, or portal. Landlord shall keep the premises fit and habitable as required by law.',
    utilityElectric: 'tenant',
    utilityGas: 'tenant',
    utilityWater: 'tenant',
    utilityTrash: 'tenant',
    utilityInternet: 'tenant',
  },

  hints: {
    deposit:
      'Tennessee URLTA does not set a dollar cap on residential security deposits (process rules apply instead). If a deposit is charged, disclose the bank/institution location at signing. Market practice is often 1–2 months’ rent.',
    lateFees:
      'URLTA: no late fee until a 5-day grace period (counted from and including the due date) has passed; fee may not exceed 10% of rent past due. If day 5 is Sunday or a legal holiday, payment on the next business day is timely for late-fee purposes.',
    landlord:
      'URLTA requires written disclosure of (1) the managing agent’s name and address, (2) an owner or agent authorized to accept service of process and notices, and (3) a maintenance phone, email, or online portal.',
    entryNotices:
      'For Davidson County leases of one year or longer, Metro rules commonly require ≥60 days’ nonrenewal notice unless the lease already provides ≥60 days. Rent-increase notice is often ≥90 days unless the lease embeds a ≥60-day increase clause. End-of-term showings need an express lease grant plus ≥24 hours’ notice.',
    insuranceMaintenance:
      'Landlord must advise in writing that landlord will not provide fire/casualty insurance for tenant’s personal property. Habitability duties cannot be waived.',
    premises:
      'If the dwelling was built before 1978, federal lead-based paint disclosure and the EPA pamphlet are required before the tenant becomes obligated.',
  },

  validateStep(stepId: LeaseStepId, a: LeaseAnswers): string | null {
    switch (stepId) {
      case 'tenant':
        return required(a.tenantName, 'Tenant name')
      case 'landlord':
        return (
          required(a.landlordName, 'Landlord name') ||
          required(a.managerName, 'Manager name') ||
          required(a.managerAddress, 'Manager address') ||
          required(a.serviceAgentName, 'Service-of-process agent name') ||
          required(a.serviceAgentAddress, 'Service-of-process agent address') ||
          required(a.maintenanceContact, 'Maintenance contact')
        )
      case 'premises':
        return required(a.premisesAddress, 'Premises address')
      case 'term':
        if (!a.startDate) return 'Lease start date is required.'
        if (!a.endDate) return 'Lease end date is required.'
        if (a.endDate < a.startDate) return 'End date must be on or after the start date.'
        if (termLengthDays(a.startDate, a.endDate) >= 365 && a.nonrenewalNoticeDays < 60) {
          return 'For Davidson County leases of one year or more, use at least 60 days’ nonrenewal notice.'
        }
        return null
      case 'rent':
        if (a.monthlyRent < 0) return 'Monthly rent cannot be negative.'
        if (a.rentDueDay < 1 || a.rentDueDay > 28) return 'Rent due day should be between 1 and 28.'
        if (a.rentIncreaseNoticeDays < 60) {
          return 'Use at least 60 days’ rent-increase notice in the lease (Davidson County practice often defaults to 90 if not embedded).'
        }
        return null
      case 'deposit':
        if (!a.chargesDeposit) return null
        if (a.depositAmount < 0) return 'Deposit amount cannot be negative.'
        return required(a.depositBankLocation, 'Deposit bank / institution location')
      case 'lateFees':
        if (a.lateFeeGraceDays < 5) return 'Grace period must be at least 5 days under URLTA.'
        if (a.lateFeePercentOfPastDue < 0 || a.lateFeePercentOfPastDue > 10) {
          return 'Late fee cannot exceed 10% of rent past due under URLTA.'
        }
        return null
      case 'utilities':
        return null
      case 'petsSmoking':
        if (a.petsAllowed && !a.petsDescription.trim()) {
          return 'Describe allowed pets (type/number) or turn pets off.'
        }
        return null
      case 'insuranceMaintenance':
        if (!a.acknowledgeNoLandlordContentsInsurance) {
          return 'Confirm the personal-property insurance disclosure (required under URLTA).'
        }
        return required(a.repairRequestProcedure, 'Repair request procedure')
      case 'entryNotices':
        if (a.entryNoticeHours < 24 && a.allowEndOfTermShowings) {
          return 'End-of-term showings require at least 24 hours’ notice under URLTA when granted in the lease.'
        }
        if (a.yearBuilt !== null && a.yearBuilt < 1978 && !a.includeLeadDisclosure) {
          return 'Pre-1978 housing: enable the lead-based paint disclosure acknowledgment (federal requirement).'
        }
        return null
      default:
        return null
    }
  },

  buildClauses(a: LeaseAnswers): LeaseClauseSection[] {
    const sections: LeaseClauseSection[] = []

    sections.push({
      heading: '1. Parties',
      paragraphs: [
        `Landlord: ${a.landlordName.trim()}.`,
        `Tenant: ${a.tenantName.trim()}.`,
        a.additionalOccupants.trim()
          ? `Additional authorized occupants: ${a.additionalOccupants.trim()}.`
          : 'No additional occupants are authorized without Landlord’s prior written consent.',
      ],
    })

    sections.push({
      heading: '2. Premises',
      paragraphs: [
        `Landlord leases to Tenant the residential premises at: ${a.premisesAddress.trim()}${
          a.unitLabel.trim() ? `, Unit ${a.unitLabel.trim()}` : ''
        }.`,
        a.yearBuilt != null ? `Approximate year built (for disclosure purposes): ${a.yearBuilt}.` : '',
      ].filter(Boolean),
    })

    sections.push({
      heading: '3. Term',
      paragraphs: [
        `The lease term begins on ${a.startDate} and ends on ${a.endDate}, unless earlier terminated as provided by law or this Agreement.`,
        `If Landlord does not intend to renew a term of one year or greater, Landlord shall give Tenant at least ${a.nonrenewalNoticeDays} days’ written notice before the end of the term of intent not to renew.`,
      ],
    })

    sections.push({
      heading: '4. Rent',
      paragraphs: [
        `Tenant shall pay monthly rent of ${money(a.monthlyRent)}, due on day ${a.rentDueDay} of each month, without demand, at the address or payment method Landlord designates in writing.`,
        `Landlord shall give Tenant at least ${a.rentIncreaseNoticeDays} days’ written notice before any rent increase takes effect (and any increase shall not take effect before the original term ends, except as otherwise allowed by law).`,
      ],
    })

    if (a.chargesDeposit) {
      sections.push({
        heading: '5. Security deposit',
        paragraphs: [
          `Tenant shall pay a security deposit of ${money(a.depositAmount)}.`,
          `Landlord shall hold the deposit in a separate account used only for security deposits. The deposit account is located at: ${a.depositBankLocation.trim()}.`,
          'Landlord and Tenant shall comply with Tenn. Code Ann. § 66-28-301 regarding inspections, listings of damages, and return of the deposit. Failure to follow statutory deposit and damage-listing requirements may forfeit Landlord’s right to retain any portion of the deposit.',
        ],
      })
    } else {
      sections.push({
        heading: '5. Security deposit',
        paragraphs: ['No security deposit is charged under this Agreement.'],
      })
    }

    sections.push({
      heading: '6. Late fees',
      paragraphs: [
        `If rent remains unpaid after a grace period of ${a.lateFeeGraceDays} days counted from and including the rent due date, Tenant may be charged a late fee not to exceed ${a.lateFeePercentOfPastDue}% of the amount of rent past due.`,
        'If the last day of the grace period is a Sunday or legal holiday, rent paid on the next business day is timely for late-fee purposes. This clause does not waive other notice requirements except as expressly stated elsewhere in bold type.',
      ],
    })

    sections.push({
      heading: '7. Utilities',
      paragraphs: [
        'Responsibility for utilities and services is allocated as follows:',
        utilityLine('Electric', a.utilityElectric),
        utilityLine('Gas', a.utilityGas),
        utilityLine('Water / sewer', a.utilityWater),
        utilityLine('Trash', a.utilityTrash),
        utilityLine('Internet / cable', a.utilityInternet),
      ],
    })

    sections.push({
      heading: '8. Pets',
      paragraphs: a.petsAllowed
        ? [
            `Pets are permitted as follows: ${a.petsDescription.trim()}.`,
            a.petFee > 0
              ? `A pet fee/deposit of ${money(a.petFee)} applies as additional consideration under this Agreement (not a waiver of other deposit rules where applicable).`
              : 'No separate pet fee is charged.',
          ]
        : ['No pets are allowed on the premises without Landlord’s prior written consent.'],
    })

    sections.push({
      heading: '9. Smoking',
      paragraphs: [
        a.smokingAllowed
          ? `Smoking is permitted${a.smokingNotes.trim() ? `: ${a.smokingNotes.trim()}` : ' as reasonably limited by Landlord rules.'}`
          : 'Smoking of any substance is prohibited in the dwelling and, unless Landlord posts otherwise, in interior common areas.',
      ],
    })

    sections.push({
      heading: '10. Personal property insurance; renters insurance',
      paragraphs: [
        'NOTICE: Landlord is not responsible for and will not provide fire or casualty insurance for Tenant’s personal property. Tenant is advised to obtain insurance covering Tenant’s belongings.',
        a.requireRentersInsurance
          ? 'Tenant shall maintain renters insurance covering personal property and personal liability during the tenancy and provide proof upon Landlord’s reasonable request.'
          : 'Tenant is encouraged, but not required by this Agreement, to maintain renters insurance.',
      ],
    })

    sections.push({
      heading: '11. Landlord and manager disclosures; maintenance',
      paragraphs: [
        `Agent authorized to manage the premises: ${a.managerName.trim()}, ${a.managerAddress.trim()}.`,
        `Owner or agent authorized to accept service of process and notices/demands: ${a.serviceAgentName.trim()}, ${a.serviceAgentAddress.trim()}.`,
        `Maintenance contact (phone, email, or portal): ${a.maintenanceContact.trim()}.`,
        a.repairRequestProcedure.trim(),
        'Landlord shall comply with building and housing codes materially affecting health and safety and shall keep the premises in a fit and habitable condition as required by URLTA. Tenant shall not waive those rights.',
      ],
    })

    sections.push({
      heading: '12. Entry',
      paragraphs: [
        `Landlord may enter the premises to inspect, make repairs, supply services, or exhibit the dwelling as provided by law and this Agreement. Except in emergencies or as otherwise allowed by law, Landlord will provide at least ${a.entryNoticeHours} hours’ notice before entry when practicable.`,
        a.allowEndOfTermShowings
          ? `During the final 30 days of the tenancy, Landlord may show the premises to prospective tenants upon at least 24 hours’ notice to Tenant.`
          : 'This Agreement does not grant Landlord a special right to show the premises to prospective tenants during the final 30 days beyond other lawful entry rights.',
      ],
    })

    if (a.includeNonpaymentNoticeWaiver) {
      sections.push({
        heading: '13. Waiver of notice of nonpayment (optional)',
        paragraphs: [
          'TENANT WAIVES THE STATUTORY NOTICE OF NONPAYMENT OTHERWISE REQUIRED BEFORE LANDLORD MAY FILE A DETAINER ACTION FOR NONPAYMENT OF RENT, TO THE EXTENT SUCH WAIVER IS PERMITTED BY TENN. CODE ANN. § 66-28-505. THIS WAIVER DOES NOT SHORTEN THE FIVE-DAY LATE-FEE GRACE PERIOD. THIS PARAGRAPH IS INTENDED TO APPEAR IN BOLD TYPE OF AT LEAST 12 POINTS.',
        ],
      })
    }

    if (a.includeLeadDisclosure || (a.yearBuilt !== null && a.yearBuilt < 1978)) {
      sections.push({
        heading: 'Lead-based paint disclosure (pre-1978 housing)',
        paragraphs: [
          'Housing built before 1978 may contain lead-based paint. Landlord shall provide the required federal lead warning statement, disclose known lead-based paint/hazards, and provide the EPA pamphlet Protect Your Family From Lead in Your Home before Tenant becomes obligated under this Agreement. Tenant acknowledges receipt of those materials when provided.',
        ],
      })
    }

    sections.push({
      heading: 'Prohibited provisions; governing law',
      paragraphs: [
        'Tenant does not waive rights or remedies under URLTA. This Agreement does not include a confession of judgment or an unlawful exculpation/indemnity for Landlord liability arising under law.',
        TN_GOVERNING_LAW,
        'Metro Nashville landlord registration (where required for the unit type) is an owner compliance obligation and is separate from this lease form.',
      ],
    })

    sections.push({
      heading: 'Signatures (wet ink)',
      paragraphs: [
        'This Agreement may be signed in wet ink counterparts. Electronic signature platforms are not required. By signing below, the parties agree to the terms stated in this residential lease.',
      ],
    })

    return sections
  },
}

function termLengthDays(start: string, end: string): number {
  const s = Date.parse(start)
  const e = Date.parse(end)
  if (!Number.isFinite(s) || !Number.isFinite(e)) return 0
  return Math.round((e - s) / (1000 * 60 * 60 * 24))
}

/** Empty answers shell; merge pack defaults + residence/property prefills in the view. */
export function emptyLeaseAnswers(pack: StatePack): LeaseAnswers {
  return {
    statePackId: pack.id,
    tenantName: '',
    additionalOccupants: '',
    landlordName: '',
    managerName: '',
    managerAddress: '',
    serviceAgentName: '',
    serviceAgentAddress: '',
    maintenanceContact: '',
    premisesAddress: '',
    unitLabel: '',
    yearBuilt: null,
    startDate: '',
    endDate: '',
    nonrenewalNoticeDays: 60,
    monthlyRent: 0,
    rentDueDay: 1,
    rentIncreaseNoticeDays: 90,
    chargesDeposit: true,
    depositAmount: 0,
    depositBankLocation: '',
    lateFeeGraceDays: 5,
    lateFeePercentOfPastDue: 10,
    utilityElectric: 'tenant',
    utilityGas: 'tenant',
    utilityWater: 'tenant',
    utilityTrash: 'tenant',
    utilityInternet: 'tenant',
    petsAllowed: false,
    petsDescription: '',
    petFee: 0,
    smokingAllowed: false,
    smokingNotes: '',
    acknowledgeNoLandlordContentsInsurance: false,
    requireRentersInsurance: true,
    repairRequestProcedure: '',
    entryNoticeHours: 24,
    allowEndOfTermShowings: true,
    includeNonpaymentNoticeWaiver: false,
    includeLeadDisclosure: false,
    ...pack.defaults,
  }
}
