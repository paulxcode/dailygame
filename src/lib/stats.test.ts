import { describe, it, expect } from 'vitest'
import { careerStats } from './stats'

describe('careerStats', () => {
  it('counts completions and groups XP by day', () => {
    const s = careerStats(
      [
        { completed_on: '2026-01-01', xp_awarded: 5 },
        { completed_on: '2026-01-01', xp_awarded: 10 },
        { completed_on: '2026-01-02', xp_awarded: 20 },
      ],
      35,
    )
    expect(s.completions).toBe(3)
    expect(s.activeDays).toBe(2)
    expect(s.bestDayXp).toBe(20)
    expect(s.avgXpPerDay).toBe(18)
  })

  it('handles an empty history', () => {
    expect(careerStats([], 0)).toEqual({
      completions: 0,
      activeDays: 0,
      bestDayXp: 0,
      avgXpPerDay: 0,
    })
  })
})
