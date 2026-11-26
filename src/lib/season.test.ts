import { describe, it, expect } from 'vitest'
import {
  SEASON_EPOCH,
  addDays,
  dayDiff,
  nextSeasonTierXp,
  seasonIndex,
  seasonTier,
  seasonWindow,
  seasonXpFrom,
} from './season'

describe('dayDiff', () => {
  it('counts calendar days', () => {
    expect(dayDiff('2026-01-05', '2026-01-06')).toBe(1)
    expect(dayDiff('2026-01-05', '2026-01-05')).toBe(0)
    expect(dayDiff('2026-01-06', '2026-01-05')).toBe(-1)
  })
})

describe('addDays', () => {
  it('crosses month boundaries', () => {
    expect(addDays('2026-01-30', 3)).toBe('2026-02-02')
  })
})

describe('seasonIndex', () => {
  it('starts at one on the epoch', () => {
    expect(seasonIndex(SEASON_EPOCH)).toBe(1)
  })

  it('holds for the whole 28-day window', () => {
    expect(seasonIndex(addDays(SEASON_EPOCH, 27))).toBe(1)
    expect(seasonIndex(addDays(SEASON_EPOCH, 28))).toBe(2)
  })
})

describe('seasonWindow', () => {
  it('reports the inclusive range and days left', () => {
    const w = seasonWindow(SEASON_EPOCH)
    expect(w).toEqual({
      index: 1,
      start: '2026-01-05',
      end: '2026-02-01',
      dayOfSeason: 1,
      daysLeft: 27,
    })
  })

  it('lands on the last day before rollover', () => {
    const w = seasonWindow(addDays(SEASON_EPOCH, 27))
    expect(w.dayOfSeason).toBe(28)
    expect(w.daysLeft).toBe(0)
    expect(seasonIndex(addDays(SEASON_EPOCH, 28))).toBe(w.index + 1)
  })
})

describe('seasonTier', () => {
  it('maps xp to a tier', () => {
    expect(seasonTier(0)).toBe('BRONZE')
    expect(seasonTier(149)).toBe('BRONZE')
    expect(seasonTier(150)).toBe('SILVER')
    expect(seasonTier(300)).toBe('GOLD')
    expect(seasonTier(1200)).toBe('MYTHIC')
  })

  it('knows the next threshold', () => {
    expect(nextSeasonTierXp(0)).toBe(150)
    expect(nextSeasonTierXp(300)).toBe(500)
    expect(nextSeasonTierXp(5000)).toBeNull()
  })
})

describe('seasonXpFrom', () => {
  it('only counts completions inside the season', () => {
    const rows = [
      { completed_on: '2026-01-04', xp_awarded: 99 },
      { completed_on: '2026-01-05', xp_awarded: 10 },
      { completed_on: '2026-01-20', xp_awarded: 5 },
    ]
    expect(seasonXpFrom(rows, '2026-01-05')).toBe(15)
  })
})
