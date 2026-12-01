import type { LeaseAnswers, LeaseClauseSection, LeaseStepId } from '../types'

/**
 * Jurisdiction content pack — like a strategy/plugin for lease rules + clause text.
 * UI steps stay shared; packs supply defaults, validation, hints, and printable clauses.
 * Future states: add `packs/california.ts` (etc.) and register in `packs/index.ts`.
 */
export interface StatePack {
  id: string
  label: string
  /** Short governing-law blurb for the printed lease. */
  governingLawSummary: string
  defaults: Partial<LeaseAnswers>
  /** Optional help text keyed by step id. */
  hints: Partial<Record<LeaseStepId, string>>
  /** Return an error message if the step is incomplete/invalid; null if OK. */
  validateStep: (stepId: LeaseStepId, answers: LeaseAnswers) => string | null
  /** Build ordered sections for the printable lease body. */
  buildClauses: (answers: LeaseAnswers) => LeaseClauseSection[]
}
