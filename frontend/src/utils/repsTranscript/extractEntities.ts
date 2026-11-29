import type { Category } from '../../types/time_entry'
import {
  ACTIVITY_ALIASES,
  PROPERTY_ALIASES,
  RESIDENT_ALIASES,
  sortedAliases,
} from './dictionaries'

export interface ExtractedEntities {
  propertyId: number | null
  propertyName: string | null
  residentName: string | null
  category: Category | null
  hours: number | null
  mileage: number | null
  fullDrive: boolean
  date: string | null
  /** Matched keyword hints (for debugging / UI) */
  matched: {
    propertyAlias?: string
    residentAlias?: string
    activityAlias?: string
  }
}

/**
 * Layer 2 — extract Brickwise entities from a normalized transcript
 * via keyword / alias matching against known properties, residents, and categories.
 */
export function extractEntities(
  normalized: string,
  defaultDate: string = todayIso(),
): ExtractedEntities {
  const lower = normalized.toLowerCase()

  const property = matchProperty(lower)
  const resident = matchResident(lower)
  const category = matchCategory(lower)
  const hours = matchHours(lower)
  const { mileage, fullDrive } = matchMileage(lower)
  const date = matchDate(lower, defaultDate)

  return {
    propertyId: property?.id ?? null,
    propertyName: property?.name ?? null,
    residentName: resident?.name ?? null,
    category: category?.category ?? null,
    hours,
    mileage,
    fullDrive,
    date,
    matched: {
      propertyAlias: property?.alias,
      residentAlias: resident?.alias,
      activityAlias: category?.alias,
    },
  }
}

function matchProperty(lower: string) {
  for (const prop of PROPERTY_ALIASES) {
    for (const alias of sortedAliases(prop.aliases)) {
      if (includesPhrase(lower, alias)) {
        return { id: prop.id, name: prop.name, alias }
      }
    }
  }
  return null
}

function matchResident(lower: string) {
  for (const resident of RESIDENT_ALIASES) {
    for (const alias of sortedAliases(resident.aliases)) {
      if (includesPhrase(lower, alias)) {
        return { name: resident.name, alias }
      }
    }
  }
  return null
}

function matchCategory(lower: string) {
  // Exact category name first
  for (const cat of ACTIVITY_ALIASES) {
    if (includesPhrase(lower, cat.category.toLowerCase())) {
      return { category: cat.category, alias: cat.category }
    }
  }

  // Prefer the earliest keyword in the transcript (not just the longest alias)
  let best: { category: (typeof ACTIVITY_ALIASES)[number]['category']; alias: string; index: number } | null =
    null
  for (const cat of ACTIVITY_ALIASES) {
    for (const alias of sortedAliases(cat.aliases)) {
      const idx = phraseIndex(lower, alias)
      if (idx >= 0 && (!best || idx < best.index || (idx === best.index && alias.length > best.alias.length))) {
        best = { category: cat.category, alias, index: idx }
      }
    }
  }
  return best ? { category: best.category, alias: best.alias } : null
}

function matchHours(lower: string): number | null {
  const patterns = [
    /(\d+\.?\d*)\s*(?:hours?|hrs?|h)\b/i,
    /\b(\d+\.?\d*)\s*h\b/i,
  ]
  for (const pattern of patterns) {
    const match = lower.match(pattern)
    if (match) {
      const hours = parseFloat(match[1])
      if (hours > 0 && hours <= 24) return hours
    }
  }
  return null
}

function matchMileage(lower: string): { mileage: number | null; fullDrive: boolean } {
  // Full drive is an explicit cue only — do NOT infer it from any mileage > 0.
  // (That coupling made "1 mile" check Full drive and then overwrite miles from the property default.)
  const fullDrive = /\bfull drive\b/.test(lower) || /\bround trip\b/.test(lower)

  let mileage: number | null = null
  const patterns = [
    /(\d+\.?\d*)\s*(?:miles?|mi)\b/i,
    /drove\s+(\d+\.?\d*)/i,
    /mileage[:\s]+(\d+\.?\d*)/i,
  ]
  for (const pattern of patterns) {
    const match = lower.match(pattern)
    if (match) {
      const n = parseFloat(match[1])
      if (n > 0) {
        mileage = n
        break
      }
    }
  }
  return { mileage, fullDrive }
}

function matchDate(lower: string, defaultDate: string): string | null {
  if (/\byesterday\b/.test(lower)) {
    const d = new Date()
    d.setDate(d.getDate() - 1)
    return toIso(d)
  }
  if (/\btomorrow\b/.test(lower)) {
    const d = new Date()
    d.setDate(d.getDate() + 1)
    return toIso(d)
  }
  if (/\btoday\b/.test(lower)) {
    return defaultDate
  }
  // Explicit YYYY-MM-DD or Month D / Month D, YYYY
  const iso = lower.match(/\b(20\d{2}-\d{2}-\d{2})\b/)
  if (iso) return iso[1]

  const months: Record<string, number> = {
    january: 1, february: 2, march: 3, april: 4, may: 5, june: 6,
    july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
    jan: 1, feb: 2, mar: 3, apr: 4, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
  }
  const m = lower.match(
    /\b(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|oct|nov|dec)\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*(20\d{2}))?\b/i,
  )
  if (m) {
    const month = months[m[1].toLowerCase()]
    const day = parseInt(m[2], 10)
    const year = m[3] ? parseInt(m[3], 10) : new Date().getFullYear()
    if (month && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    }
  }
  return null
}

function includesPhrase(haystack: string, needle: string): boolean {
  return phraseIndex(haystack, needle) >= 0
}

function phraseIndex(haystack: string, needle: string): number {
  const n = needle.toLowerCase().trim()
  if (!n) return -1
  const escaped = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')
  const re = new RegExp(`(?:^|[^a-z0-9])(${escaped})(?:[^a-z0-9]|$)`, 'i')
  const m = re.exec(haystack)
  return m?.index ?? -1
}

function todayIso(): string {
  return toIso(new Date())
}

function toIso(d: Date): string {
  return d.toISOString().split('T')[0]
}
