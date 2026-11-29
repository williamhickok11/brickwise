import type { CreateTimeEntryRequest } from '../../types/time_entry'
import type { ExtractedEntities } from './extractEntities'

export interface MappedTimeEntryResult {
  /** Payload ready for `timeEntryApi.create` / REPS store */
  payload: CreateTimeEntryRequest
  confidence: 'high' | 'medium' | 'low'
  /** Human-readable notes about defaults / gaps */
  defaultsApplied: string[]
  entities: ExtractedEntities
  normalizedText: string
}

export interface MapOptions {
  /** Fallback date when transcript has none (YYYY-MM-DD) */
  defaultDate?: string
  /** Fallback hours when none parsed (0 = leave for user review) */
  defaultHours?: number
  /** Fallback category when none matched */
  defaultCategory?: string
  rawTranscript?: string
}

/**
 * Layer 3 — map extracted entities + normalized text into a CreateTimeEntryRequest,
 * filling defaults for anything missing so the UI can submit or prompt for review.
 */
export function mapToTimeEntry(
  normalizedText: string,
  entities: ExtractedEntities,
  options: MapOptions = {},
): MappedTimeEntryResult {
  const defaultsApplied: string[] = []
  const today = options.defaultDate ?? new Date().toISOString().split('T')[0]

  const date = entities.date ?? today
  if (!entities.date) defaultsApplied.push(`date→${date}`)

  let hours = entities.hours
  if (hours == null || hours <= 0) {
    hours = options.defaultHours ?? 0
    defaultsApplied.push(hours > 0 ? `hours→${hours}` : 'hours→needs review')
  }

  let category = entities.category ?? options.defaultCategory ?? ''
  if (!entities.category) {
    // Soft default for rent/tenant chatter when keywords missed exact map
    if (/\b(tenant|resident|lease)\b/i.test(normalizedText)) {
      category = 'Property Management'
      defaultsApplied.push('category→Property Management (tenant/lease cue)')
    } else if (!category) {
      defaultsApplied.push('category→needs review')
    }
  }

  const description = buildDescription(normalizedText, entities, options.rawTranscript)
  const mileage = entities.mileage ?? 0
  if (entities.mileage == null) defaultsApplied.push('mileage→0')

  const notesParts: string[] = []
  if (entities.residentName) notesParts.push(`Resident: ${entities.residentName}`)
  if (entities.matched.activityAlias && entities.category) {
    notesParts.push(`Matched activity: ${entities.matched.activityAlias}`)
  }

  const payload: CreateTimeEntryRequest = {
    property_id: entities.propertyId,
    date,
    category,
    description,
    hours,
    notes: notesParts.join(' · '),
    mileage,
    full_drive: entities.fullDrive,
  }

  const confidence = scoreConfidence(entities, hours, category)

  return {
    payload,
    confidence,
    defaultsApplied,
    entities,
    normalizedText,
  }
}

function buildDescription(
  normalized: string,
  entities: ExtractedEntities,
  raw?: string,
): string {
  let desc = normalized

  desc = desc.replace(/\b(today|yesterday|tomorrow)[:\s]*/gi, '')
  desc = desc.replace(/(\d+\.?\d*)\s*(?:hours?|hrs?|h)\b/gi, '')
  desc = desc.replace(/(\d+\.?\d*)\s*(?:miles?|mi)\b/gi, '')
  desc = desc.replace(/drove\s+(\d+\.?\d*)?/gi, '')
  desc = desc.replace(/\bfull drive\b/gi, '')
  desc = desc.replace(/^[,.\s]+|[,.\s]+$/g, '')
  desc = desc.replace(/\s+/g, ' ').trim()
  desc = desc.replace(/\s+,/g, ',').replace(/,\s*\./g, '.')

  if (entities.residentName && !new RegExp(entities.residentName, 'i').test(desc)) {
    desc = `${desc} (${entities.residentName})`.trim()
  }

  if (desc.length < 8 && raw?.trim()) {
    desc = raw.trim()
  }

  // Cap to backend validator limit (2000)
  if (desc.length > 2000) desc = desc.slice(0, 2000)

  return desc || raw?.trim() || 'REPS activity'
}

function scoreConfidence(
  entities: ExtractedEntities,
  hours: number,
  category: string,
): 'high' | 'medium' | 'low' {
  let score = 0
  if (hours > 0) score += 2
  if (category) score += 2
  if (entities.propertyId != null) score += 1
  if (entities.date) score += 1
  if (entities.residentName) score += 1

  if (score >= 5) return 'high'
  if (score >= 3) return 'medium'
  return 'low'
}
