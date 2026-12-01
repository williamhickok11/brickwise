import { tennesseePack } from './tennessee'
import type { StatePack } from './types'

const packs: Record<string, StatePack> = {
  TN: tennesseePack,
}

/** Resolve a jurisdiction pack. Default TN until other state packs ship. */
export function getStatePack(id: string = 'TN'): StatePack {
  return packs[id] ?? tennesseePack
}

export function listStatePacks(): StatePack[] {
  return Object.values(packs)
}

export type { StatePack } from './types'
