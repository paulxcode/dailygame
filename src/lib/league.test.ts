import { describe, it, expect } from 'vitest'
import {
  COHORT_SIZE,
  LEAGUE_TIERS,
  cohortId,
  movement,
  tierAt,
  tierFromXp,
  tierIndex,
} from './league'

describe('tiers', () => {
  it('clamps out-of-range indexes', () => {
    expect(tierAt(-3)).toBe('bronze')
    expect(tierAt(99)).toBe('champion')
  })

  it('maps xp to a tier', () => {
    expect(tierFromXp(0)).toBe('bronze')
    expect(tierFromXp(40)).toBe('silver')
    expect(tierFromXp(120)).toBe('gold')
    expect(tierFromXp(250)).toBe('sapphire')
    expect(tierFromXp(400)).toBe('diamond')
  })

  it('round-trips index lookups', () => {
    for (const tier of LEAGUE_TIERS) expect(tierAt(tierIndex(tier))).toBe(tier)
  })
})

describe('movement', () => {
  it('promotes the top five', () => {
    expect(movement(1, COHORT_SIZE, 'gold')).toBe('promote')
    expect(movement(5, COHORT_SIZE, 'gold')).toBe('promote')
  })

  it('holds the middle', () => {
    expect(movement(15, COHORT_SIZE, 'gold')).toBe('stay')
  })

  it('demotes the bottom five', () => {
    expect(movement(30, COHORT_SIZE, 'gold')).toBe('demote')
    expect(movement(26, COHORT_SIZE, 'gold')).toBe('demote')
  })

  it('cannot promote past champion or demote below bronze', () => {
    expect(movement(1, COHORT_SIZE, 'champion')).toBe('stay')
    expect(movement(30, COHORT_SIZE, 'bronze')).toBe('stay')
  })

  it('is stable for an empty cohort', () => {
    expect(movement(1, 0, 'gold')).toBe('stay')
  })
})

describe('cohortId', () => {
  it('is stable for a user and week', () => {
    expect(cohortId('u1', '2026-05-04')).toBe(cohortId('u1', '2026-05-04'))
  })

  it('stays within the cohort count', () => {
    const id = cohortId('u1', '2026-05-04')
    expect(id).toBeGreaterThanOrEqual(0)
    expect(id).toBeLessThan(40)
  })

  it('moves across weeks or users', () => {
    const a = cohortId('u1', '2026-05-04')
    const b = cohortId('u1', '2026-05-11')
    const c = cohortId('u2', '2026-05-04')
    expect([a, b, c].every((n) => n >= 0 && n < 40)).toBe(true)
    expect(a === b && b === c).toBe(false)
  })
})
