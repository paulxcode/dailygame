import { describe, it, expect } from 'vitest'
import { nextStreak } from './streak'

describe('nextStreak', () => {
  it('first ever completion starts at 1', () => {
    expect(nextStreak(null, '2026-11-25', 0, 0)).toEqual({ current: 1, longest: 1 })
  })
  it('same day keeps the streak', () => {
    expect(nextStreak('2026-11-25', '2026-11-25', 4, 7)).toEqual({ current: 4, longest: 7 })
  })
  it('consecutive day increments', () => {
    expect(nextStreak('2026-11-24', '2026-11-25', 4, 4)).toEqual({ current: 5, longest: 5 })
  })
  it('a gap resets to 1 but keeps the longest', () => {
    expect(nextStreak('2026-11-20', '2026-11-25', 9, 12)).toEqual({ current: 1, longest: 12 })
  })
  it('handles year rollover', () => {
    expect(nextStreak('2025-12-31', '2026-01-01', 3, 3)).toEqual({ current: 4, longest: 4 })
  })
  it('handles leap day', () => {
    expect(nextStreak('2028-02-29', '2028-03-01', 3, 3)).toEqual({ current: 4, longest: 4 })
  })
})
