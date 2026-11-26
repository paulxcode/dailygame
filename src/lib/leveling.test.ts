import { describe, it, expect } from 'vitest'
import { xpForSize, xpForLevel, levelForXp, levelProgress, rankForLevel } from './leveling'

describe('xpForSize', () => {
  it('maps sizes to xp', () => {
    expect(xpForSize('small')).toBe(5)
    expect(xpForSize('medium')).toBe(10)
    expect(xpForSize('big')).toBe(20)
  })
})

describe('xpForLevel', () => {
  it('level 1 needs 0 xp', () => expect(xpForLevel(1)).toBe(0))
  it('level 2 needs 100 xp', () => expect(xpForLevel(2)).toBe(100))
  it('level 3 needs 300 xp', () => expect(xpForLevel(3)).toBe(300))
  it('level 4 needs 600 xp', () => expect(xpForLevel(4)).toBe(600))
})

describe('levelForXp', () => {
  it('returns the level for a given total xp', () => {
    expect(levelForXp(0)).toBe(1)
    expect(levelForXp(99)).toBe(1)
    expect(levelForXp(100)).toBe(2)
    expect(levelForXp(299)).toBe(2)
    expect(levelForXp(300)).toBe(3)
  })
  it('guards non-finite and negative xp', () => {
    expect(levelForXp(Infinity)).toBe(1)
    expect(levelForXp(-5)).toBe(1)
  })
})

describe('rankForLevel', () => {
  it('maps level bands to ranks', () => {
    expect(rankForLevel(1)).toBe('ROOKIE')
    expect(rankForLevel(2)).toBe('ROOKIE')
    expect(rankForLevel(3)).toBe('CONTENDER')
    expect(rankForLevel(5)).toBe('GRINDER')
    expect(rankForLevel(8)).toBe('CHAMPION')
    expect(rankForLevel(12)).toBe('LEGEND')
    expect(rankForLevel(16)).toBe('MYTHIC')
    expect(rankForLevel(99)).toBe('MYTHIC')
  })
})

describe('levelProgress', () => {
  it('reports progress into the current level', () => {
    const p = levelProgress(150)
    expect(p.level).toBe(2)
    expect(p.into).toBe(50)
    expect(p.span).toBe(200)
    expect(p.pct).toBe(25)
  })
  it('is 0% exactly at a level floor', () => {
    expect(levelProgress(100).pct).toBe(0)
  })
  it('caps at 100% just below the next level', () => {
    const p = levelProgress(299)
    expect(p.level).toBe(2)
    expect(p.pct).toBe(100)
  })
  it('clamps negative xp to the first level', () => {
    const p = levelProgress(-5)
    expect(p.level).toBe(1)
    expect(p.into).toBe(0)
    expect(p.pct).toBe(0)
  })
})
