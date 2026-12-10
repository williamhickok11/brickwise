import { CATEGORIES, type Category } from '../../types/time_entry'

/**
 * Keyword dictionaries for Brickwise REPS entity extraction.
 * Property IDs match live Supabase rows (ids 1–6) as of the voice-parser setup.
 */

export interface PropertyAlias {
  id: number
  name: string
  /** Lowercase phrases / tokens that map to this property */
  aliases: string[]
}

export interface ResidentAlias {
  name: string
  aliases: string[]
}

export interface ActivityAlias {
  category: Category
  aliases: string[]
}

export const PROPERTY_ALIASES: PropertyAlias[] = [
  {
    id: 1,
    name: '3522 Woodbridge Drive',
    aliases: ['woodbridge', '3522 woodbridge', '3522', 'woodbridge drive'],
  },
  {
    id: 2,
    name: '3421 Meadowlake Terrace',
    aliases: ['meadowlake', '3421 meadowlake', '3421', 'meadowlake terrace'],
  },
  {
    id: 3,
    name: '2813 Mossdale Drive',
    aliases: ['mossdale', '2813 mossdale', '2813', 'mossdale drive'],
  },
  {
    id: 4,
    name: '3500 Saindon Street',
    aliases: ['saindon', '3500 saindon', '3500', 'saindon street', 'saindon st'],
  },
  {
    id: 5,
    name: '5202 Park Avenue',
    aliases: ['park avenue', '5202 park', '5202', 'park ave'],
  },
  {
    id: 6,
    name: '5927 Old Harding Pike',
    aliases: ['old harding', 'old harding pike', '5927', 'harding pike', '5927 old harding'],
  },
]

export const RESIDENT_ALIASES: ResidentAlias[] = [
  {
    name: 'Taylor Henry',
    aliases: ['taylor henry', 'taylor', 't henry'],
  },
]

export const ACTIVITY_ALIASES: ActivityAlias[] = [
  {
    category: 'Accounting & Admin',
    aliases: [
      'rent',
      'payment',
      'pay',
      'paid',
      'deposit',
      'zelle',
      'venmo',
      'apple pay',
      'cash app',
      'paycheck',
      'invoice',
      'accounting',
      'admin',
      'past due',
      'delinquent',
      'pay-or-quit',
      'background check',
    ],
  },
  {
    category: 'Maintenance & Repairs',
    aliases: [
      'maintenance',
      'repair',
      'fixed',
      'fix',
      'cleaned',
      'cleaning',
      'faucet',
      'leak',
      'plumbing',
      'hvac',
      'appliance',
    ],
  },
  {
    category: 'Property Management',
    aliases: [
      'property management',
      'showed',
      'showing',
      'lease',
      'tenant',
      'move-in',
      'move out',
      'moved',
      'walked',
      'inspection',
      'application',
      'resident',
    ],
  },
  {
    category: 'Contractor Oversight',
    aliases: ['contractor', 'oversight', 'subcontractor', 'vendor'],
  },
  {
    category: 'Construction Oversight',
    aliases: ['construction', 'remodel', 'renovation', 'build-out'],
  },
  {
    category: 'Deal Sourcing',
    aliases: ['deal sourcing', 'sourcing', 'acquisition', 'underwriting'],
  },
  {
    category: 'Software Management',
    aliases: ['software', 'brickwise', 'quickbooks', 'qbo', 'coding'],
  },
  {
    category: 'reps',
    aliases: ['reps', 'real estate professional', 'real estate professional status'],
  },
]

/** Prefer longer alias matches first so "old harding pike" wins over "harding". */
export function sortedAliases(aliases: string[]): string[] {
  return [...aliases].sort((a, b) => b.length - a.length)
}

export { CATEGORIES }
