import { normalizeTranscript } from './normalizeTranscript'
import { extractEntities } from './extractEntities'
import { mapToTimeEntry, type MappedTimeEntryResult } from './mapToTimeEntry'

export { normalizeTranscript } from './normalizeTranscript'
export { extractEntities } from './extractEntities'
export { mapToTimeEntry } from './mapToTimeEntry'
export { PROPERTY_ALIASES, RESIDENT_ALIASES, ACTIVITY_ALIASES } from './dictionaries'
export { suggestRepsMatches, confirmedRepsMatches } from './suggestMatches'
export type { MappedTimeEntryResult } from './mapToTimeEntry'
export type { ExtractedEntities } from './extractEntities'
export type { RepsSuggestion, RepsSuggestionKind } from './suggestMatches'

/**
 * Full pipeline: raw transcript → normalize → extract → map to CreateTimeEntryRequest.
 */
export function transcriptToTimeEntry(
  rawTranscript: string,
  options?: { defaultDate?: string; defaultHours?: number; defaultCategory?: string },
): MappedTimeEntryResult {
  const normalizedText = normalizeTranscript(rawTranscript)
  const entities = extractEntities(normalizedText, options?.defaultDate)
  return mapToTimeEntry(normalizedText, entities, {
    defaultCategory: 'Property Management',
    ...options,
    rawTranscript,
  })
}
