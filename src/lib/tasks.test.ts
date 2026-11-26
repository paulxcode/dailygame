import { describe, it, expect } from 'vitest'
import { tasksDueToday } from './tasks'
import type { Task } from './types'

function task(overrides: Partial<Task>): Task {
  return {
    id: '1',
    user_id: 'u',
    title: 't',
    size: 'small',
    xp: 5,
    kind: 'recurring',
    goal_tag: null,
    due_date: null,
    active: true,
    completed_at: null,
    created_at: '2026-01-01T00:00:00Z',
    ...overrides,
  }
}

describe('tasksDueToday', () => {
  it('always includes recurring tasks', () => {
    expect(tasksDueToday([task({})], '2026-11-25')).toHaveLength(1)
  })
  it('includes one-offs due today or earlier when not completed', () => {
    expect(tasksDueToday([task({ kind: 'oneoff', due_date: '2026-11-20' })], '2026-11-25')).toHaveLength(1)
  })
  it('excludes future one-offs', () => {
    expect(tasksDueToday([task({ kind: 'oneoff', due_date: '2026-12-01' })], '2026-11-25')).toHaveLength(0)
  })
  it('includes a one-off completed today but not one completed another day', () => {
    const doneToday = task({ kind: 'oneoff', due_date: '2026-11-20', completed_at: '2026-11-25T10:00:00Z' })
    const doneBefore = task({ kind: 'oneoff', due_date: '2026-11-20', completed_at: '2026-11-24T10:00:00Z' })
    expect(tasksDueToday([doneToday], '2026-11-25')).toHaveLength(1)
    expect(tasksDueToday([doneBefore], '2026-11-25')).toHaveLength(0)
  })
})
