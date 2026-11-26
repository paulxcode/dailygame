import { describe, it, expect } from 'vitest'
import { pickDailyTasks } from './pickDailyTasks'
import type { LibraryTask } from './types'

function lib(goal: 'job' | 'fitness', n: number): LibraryTask[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `${goal}-${i}`,
    goal_tag: goal,
    title: `${goal} ${i}`,
    size: 'small',
    xp: 5,
  }))
}

describe('pickDailyTasks', () => {
  it('picks up to perDay across goals round-robin', () => {
    const tasks = pickDailyTasks([...lib('job', 3), ...lib('fitness', 3)], ['job', 'fitness'], 4)
    expect(tasks).toHaveLength(4)
    expect(tasks.map((t) => t.goal_tag)).toEqual(['job', 'fitness', 'job', 'fitness'])
  })
  it('returns fewer when the library is smaller than perDay', () => {
    expect(pickDailyTasks(lib('job', 2), ['job'], 5)).toHaveLength(2)
  })
  it('handles an empty bucket for one goal', () => {
    const tasks = pickDailyTasks(lib('job', 5), ['job', 'fitness'], 3)
    expect(tasks).toHaveLength(3)
    expect(tasks.every((t) => t.goal_tag === 'job')).toBe(true)
  })
  it('handles a single goal', () => {
    expect(pickDailyTasks(lib('job', 5), ['job'], 3)).toHaveLength(3)
  })
})
