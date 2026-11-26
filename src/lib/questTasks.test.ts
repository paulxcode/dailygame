import { describe, it, expect } from 'vitest'
import { missingQuestTasks, questTaskDrafts } from './questTasks'
import type { QuestItem } from './dailyQuest'
import type { Task } from './types'

const quest: QuestItem[] = [
  { id: 'a', goal_tag: 'job', title: 'Apply to 3 jobs', size: 'big', xp: 20 },
  { id: 'b', goal_tag: 'fitness', title: '10-minute walk', size: 'small', xp: 5 },
]

function task(partial: Partial<Task>): Task {
  return {
    id: 't1',
    user_id: 'u1',
    title: 'Apply to 3 jobs',
    size: 'big',
    xp: 20,
    kind: 'oneoff',
    goal_tag: 'job',
    due_date: '2026-05-04',
    active: true,
    completed_at: null,
    created_at: '2026-05-04T08:00:00Z',
    ...partial,
  }
}

describe('missingQuestTasks', () => {
  it('returns every quest when nothing exists for today', () => {
    expect(missingQuestTasks(quest, [], '2026-05-04')).toHaveLength(2)
  })

  it('skips quests already materialised for today', () => {
    const missing = missingQuestTasks(quest, [task({})], '2026-05-04')
    expect(missing.map((q) => q.id)).toEqual(['b'])
  })

  it('ignores tasks from another day', () => {
    const missing = missingQuestTasks(quest, [task({ due_date: '2026-05-03' })], '2026-05-04')
    expect(missing).toHaveLength(2)
  })

  it('matches titles case-insensitively', () => {
    const missing = missingQuestTasks(quest, [task({ title: '  apply to 3 JOBS ' })], '2026-05-04')
    expect(missing.map((q) => q.id)).toEqual(['b'])
  })
})

describe('questTaskDrafts', () => {
  it('builds one-off tasks due today', () => {
    const [draft] = questTaskDrafts(quest, 'u1', '2026-05-04')
    expect(draft).toEqual({
      user_id: 'u1',
      title: 'Apply to 3 jobs',
      size: 'big',
      xp: 20,
      goal_tag: 'job',
      kind: 'oneoff',
      due_date: '2026-05-04',
      description: null,
    })
  })

  it('carries the library description onto the task', () => {
    const [draft] = questTaskDrafts(
      [{ ...quest[0], description: 'Three applications. Quantity has a quality all its own.' }],
      'u1',
      '2026-05-04',
    )
    expect(draft.description).toBe('Three applications. Quantity has a quality all its own.')
  })
})
