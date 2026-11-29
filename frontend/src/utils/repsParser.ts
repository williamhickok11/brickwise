import { transcriptToTimeEntry } from '@/utils/repsTranscript'
import type { CreateTimeEntryRequest } from '@/types/time_entry'

export interface ParsedREPSEntry {
  hours: number
  category: string
  description: string
  date: string // YYYY-MM-DD format
  mileage: number
  full_drive: boolean
  confidence: 'high' | 'medium' | 'low'
  /** Set when a known property alias matched (ids 1–6) */
  property_id: number | null
  /** Set when a known resident alias matched */
  resident_name: string | null
  /** CreateTimeEntryRequest-shaped payload (notes filled) */
  payload: CreateTimeEntryRequest
  defaults_applied: string[]
}

/**
 * Parses free-form / spoken transcript text into REPS fields.
 * Orchestrates normalize → extract → map (see `utils/repsTranscript/`).
 */
export function parseREPSText(text: string, defaultDate: string = getTodayDate()): ParsedREPSEntry {
  const result = transcriptToTimeEntry(text, { defaultDate })
  const { payload, confidence, defaultsApplied, entities } = result

  return {
    hours: payload.hours,
    category: payload.category,
    description: payload.description,
    date: payload.date,
    mileage: payload.mileage,
    full_drive: payload.full_drive,
    confidence,
    property_id: payload.property_id,
    resident_name: entities.residentName,
    payload,
    defaults_applied: defaultsApplied,
  }
}

function getTodayDate(): string {
  return new Date().toISOString().split('T')[0]
}
