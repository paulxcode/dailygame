import { hashString } from './dailyQuest'

export const LEAGUE_TIERS = [
  'bronze',
  'silver',
  'gold',
  'sapphire',
  'diamond',
  'champion',
] as const

export type LeagueTier = (typeof LEAGUE_TIERS)[number]

export const COHORT_SIZE = 30
export const PROMOTE_COUNT = 5
export const DEMOTE_COUNT = 5
export const COHORTS_PER_TIER = 40

export const LEAGUE_LABELS: Record<LeagueTier, string> = {
  bronze: 'BRONZE',
  silver: 'SILVER',
  gold: 'GOLD',
  sapphire: 'SAPPHIRE',
  diamond: 'DIAMOND',
  champion: 'CHAMPION',
}

export function tierIndex(tier: LeagueTier): number {
  return LEAGUE_TIERS.indexOf(tier)
}

export function tierAt(index: number): LeagueTier {
  const clamped = Math.max(0, Math.min(LEAGUE_TIERS.length - 1, index))
  return LEAGUE_TIERS[clamped]
}

export function tierFromXp(weekXp: number): LeagueTier {
  if (weekXp >= 400) return 'diamond'
  if (weekXp >= 250) return 'sapphire'
  if (weekXp >= 120) return 'gold'
  if (weekXp >= 40) return 'silver'
  return 'bronze'
}

export type Movement = 'promote' | 'stay' | 'demote'

export function movement(rank: number, cohortSize: number, tier: LeagueTier): Movement {
  if (cohortSize <= 0 || rank < 1) return 'stay'
  if (rank <= PROMOTE_COUNT && tier !== 'champion') return 'promote'
  if (rank > cohortSize - DEMOTE_COUNT && tier !== 'bronze') return 'demote'
  return 'stay'
}

export function cohortId(userId: string, weekStart: string, cohorts = COHORTS_PER_TIER): number {
  return hashString(`${userId}::${weekStart}`) % cohorts
}
