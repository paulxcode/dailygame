import { describe, it, expect } from 'vitest'
import { BOSS_HP, bossState, pickBossGoal } from './boss'

describe('pickBossGoal', () => {
  it('targets the goal with the least xp', () => {
    expect(pickBossGoal(['job', 'fitness', 'learning'], { job: 40, fitness: 5, learning: 20 })).toBe(
      'fitness',
    )
  })

  it('treats a missing goal as zero xp', () => {
    expect(pickBossGoal(['job', 'finance'], { job: 10 })).toBe('finance')
  })

  it('returns null with no goals', () => {
    expect(pickBossGoal([], { job: 10 })).toBeNull()
  })
})

describe('bossState', () => {
  it('reports remaining hp and progress', () => {
    const boss = bossState(['job', 'fitness'], { job: 0, fitness: 30 })
    expect(boss).not.toBeNull()
    expect(boss?.goal).toBe('job')
    expect(boss?.remaining).toBe(BOSS_HP)
    expect(boss?.pct).toBe(0)
    expect(boss?.defeated).toBe(false)
  })

  it('marks the boss defeated at full damage', () => {
    const boss = bossState(['job'], { job: 60 })
    expect(boss?.defeated).toBe(true)
    expect(boss?.remaining).toBe(0)
    expect(boss?.pct).toBe(100)
  })

  it('clamps progress past the hp cap', () => {
    const boss = bossState(['job'], { job: 500 })
    expect(boss?.pct).toBe(100)
    expect(boss?.remaining).toBe(0)
  })

  it('returns null with no goals', () => {
    expect(bossState([], {})).toBeNull()
  })
})
