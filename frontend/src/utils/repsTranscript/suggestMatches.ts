import type { Category } from '../../types/time_entry'
import {
  ACTIVITY_ALIASES,
  PROPERTY_ALIASES,
  sortedAliases,
} from './dictionaries'
import { extractEntities } from './extractEntities'
import { normalizeTranscript } from './normalizeTranscript'

export type RepsSuggestionKind = 'property' | 'task'

export interface RepsSuggestion {
  kind: RepsSuggestionKind
  /** Stable key for list rendering */
  key: string
  label: string
  /** Alias or keyword that produced this match */
  matchedAlias: string
  propertyId?: number
  category?: Category
}

const MIN_PREFIX_LENGTH = 2

/**
 * Suggest property and task matches from free-form REPS text.
 * Uses the same dictionaries and entity extraction quick capture uses,
 * plus prefix matching so partial typing can surface the same aliases.
 */
export function suggestRepsMatches(rawText: string): RepsSuggestion[] {
  const normalized = normalizeTranscript(rawText)
  if (!normalized) return []

  const lower = normalized.toLowerCase()
  const entities = extractEntities(normalized)
  const suggestions: RepsSuggestion[] = []
  const seen = new Set<string>()

  if (entities.propertyId != null && entities.propertyName) {
    pushSuggestion(suggestions, seen, {
      kind: 'property',
      key: `property-${entities.propertyId}`,
      label: entities.propertyName,
      matchedAlias: entities.matched.propertyAlias ?? entities.propertyName,
      propertyId: entities.propertyId,
    })
  }

  if (entities.category) {
    pushSuggestion(suggestions, seen, {
      kind: 'task',
      key: `task-${entities.category}`,
      label: entities.category,
      matchedAlias: entities.matched.activityAlias ?? entities.category,
      category: entities.category,
    })
  }

  for (const fragment of typingFragments(lower)) {
    if (fragment.length < MIN_PREFIX_LENGTH) continue

    for (const prop of PROPERTY_ALIASES) {
      const alias = matchingAlias(fragment, [prop.name, ...prop.aliases])
      if (!alias) continue
      pushSuggestion(suggestions, seen, {
        kind: 'property',
        key: `property-${prop.id}`,
        label: prop.name,
        matchedAlias: alias,
        propertyId: prop.id,
      })
    }

    for (const activity of ACTIVITY_ALIASES) {
      const alias = matchingAlias(fragment, [activity.category, ...activity.aliases])
      if (!alias) continue
      pushSuggestion(suggestions, seen, {
        kind: 'task',
        key: `task-${activity.category}`,
        label: activity.category,
        matchedAlias: alias,
        category: activity.category,
      })
    }
  }

  return suggestions
}

/** Confirmed dictionary hits — same rules quick capture uses to auto-fill. */
export function confirmedRepsMatches(rawText: string): {
  propertyId: number | null
  category: Category | null
} {
  const normalized = normalizeTranscript(rawText)
  if (!normalized) {
    return { propertyId: null, category: null }
  }
  const entities = extractEntities(normalized)
  return {
    propertyId: entities.propertyId,
    category: entities.category,
  }
}

function typingFragments(lower: string): string[] {
  const tokens = lower.split(/[^a-z0-9]+/).filter(Boolean)
  if (tokens.length === 0) return []
  const last = tokens[tokens.length - 1]
  const lastTwo = tokens.length >= 2 ? `${tokens[tokens.length - 2]} ${last}` : last
  return [...new Set([lastTwo, last, lower])]
}

function matchingAlias(fragment: string, aliases: string[]): string | null {
  for (const alias of sortedAliases(aliases.map((a) => a.toLowerCase()))) {
    if (alias.startsWith(fragment) || alias === fragment) {
      return alias
    }
  }
  return null
}

function pushSuggestion(
  suggestions: RepsSuggestion[],
  seen: Set<string>,
  suggestion: RepsSuggestion,
) {
  if (seen.has(suggestion.key)) return
  seen.add(suggestion.key)
  suggestions.push(suggestion)
}
