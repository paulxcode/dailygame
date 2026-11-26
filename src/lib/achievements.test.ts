import { describe, it, expect } from 'vitest'
import { achievements } from './achievements'

function unlockedIds(stats: Parameters<typeof achievements>[0]) {
  return achievements(stats).filter((a) => a.unlocked).map((a) => a.id)
}

describe('achievements', () => {
  it('locks everything for a brand-new player', () => {
    expect(unlockedIds({ xp: 0, level: 1, longestStreak: 0, totalTasks: 0, perfectToday: false })).toEqual([])
  })
  it('unlocks streak, level, task and xp milestones', () => {
    const ids = unlockedIds({ xp: 1000, level: 10, longestStreak: 30, totalTasks: 100, perfectToday: true })
    expect(ids).toContain('streak30')
    expect(ids).toContain('level10')
    expect(ids).toContain('tasks100')
    expect(ids).toContain('xp1000')
    expect(ids).toContain('perfect')
  })
  it('needs exactly 7 for the week badge', () => {
    expect(unlockedIds({ xp: 0, level: 1, longestStreak: 6, totalTasks: 0, perfectToday: false })).not.toContain('streak7')
    expect(unlockedIds({ xp: 0, level: 1, longestStreak: 7, totalTasks: 0, perfectToday: false })).toContain('streak7')
  })
  it('reports progress toward each badge', () => {
    const week = achievements({
      xp: 0,
      level: 1,
      longestStreak: 5,
      totalTasks: 0,
      perfectToday: false,
    }).find((a) => a.id === 'streak7')
    expect(week).toMatchObject({ progress: 5, target: 7, unlocked: false })
  })
})
