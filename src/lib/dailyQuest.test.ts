import { describe, it, expect } from 'vitest'
import {
  dailyQuest,
  globalQuestSeed,
  hashString,
  questSizePlan,
  readQuestSeed,
  seededRng,
  shareQuestUrl,
} from './dailyQuest'
import type { QuestItem } from './dailyQuest'
import type { GoalTag } from './types'
import type { TaskSize } from './leveling'

function lib(goal: GoalTag, count: number, size: TaskSize = 'small'): QuestItem[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `${goal}-${size}-${i}`,
    goal_tag: goal,
    title: `${goal} task ${i}`,
    size,
    xp: size === 'big' ? 20 : size === 'medium' ? 10 : 5,
  })) as QuestItem[]
}

const mixed: QuestItem[] = [
  ...lib('job', 4, 'small'),
  ...lib('job', 3, 'medium'),
  ...lib('job', 2, 'big'),
  ...lib('fitness', 4, 'small'),
  ...lib('fitness', 3, 'medium'),
  ...lib('fitness', 2, 'big'),
]

describe('hashString', () => {
  it('is stable for the same input', () => {
    expect(hashString('2026-01-01::abc')).toBe(hashString('2026-01-01::abc'))
  })

  it('differs for different input', () => {
    expect(hashString('a')).not.toBe(hashString('b'))
  })
})

describe('seededRng', () => {
  it('stays inside [0, 1)', () => {
    const rng = seededRng('seed')
    for (let i = 0; i < 50; i++) {
      const n = rng()
      expect(n).toBeGreaterThanOrEqual(0)
      expect(n).toBeLessThan(1)
    }
  })

  it('repeats for the same seed', () => {
    const a = seededRng('same')
    const b = seededRng('same')
    expect([a(), a(), a()]).toEqual([b(), b(), b()])
  })
})

describe('globalQuestSeed', () => {
  it('depends only on the date, so every player shares it', () => {
    expect(globalQuestSeed('2026-05-04')).toBe(globalQuestSeed('2026-05-04'))
    expect(globalQuestSeed('2026-05-04')).not.toBe(globalQuestSeed('2026-05-05'))
  })
})

describe('questSizePlan', () => {
  it('ramps count and size pool with level', () => {
    expect(questSizePlan(1)).toEqual({ count: 3, sizes: ['small', 'medium'] })
    expect(questSizePlan(3).count).toBe(3)
    expect(questSizePlan(3).sizes).toContain('big')
    expect(questSizePlan(5).count).toBe(4)
    expect(questSizePlan(9).count).toBe(5)
  })
})

describe('dailyQuest', () => {
  it('returns the same quest for the same seed', () => {
    const seed = globalQuestSeed('2026-05-04')
    expect(dailyQuest(mixed, ['job', 'fitness'], 4, seed)).toEqual(
      dailyQuest(mixed, ['job', 'fitness'], 4, seed),
    )
  })

  it('returns a different set on another date', () => {
    const a = dailyQuest(mixed, ['job', 'fitness'], 4, globalQuestSeed('2026-05-04'))
    const b = dailyQuest(mixed, ['job', 'fitness'], 4, globalQuestSeed('2026-05-05'))
    expect(a.map((q) => q.id)).not.toEqual(b.map((q) => q.id))
  })

  it('never repeats a quest', () => {
    const quest = dailyQuest(mixed, ['job', 'fitness', 'learning'], 9, 'seed-1')
    expect(new Set(quest.map((q) => q.id)).size).toBe(quest.length)
  })

  it('stays within the level size pool', () => {
    const beginner = dailyQuest(mixed, ['job', 'fitness'], 1, 'seed-lvl1')
    expect(beginner.every((q) => q.size !== 'big')).toBe(true)
    expect(beginner).toHaveLength(3)
  })

  it('grows to five quests at level 9', () => {
    const veteran = dailyQuest(mixed, ['job', 'fitness'], 9, 'seed-lvl9')
    expect(veteran).toHaveLength(5)
  })

  it('falls back to every goal when none are picked', () => {
    const quest = dailyQuest(mixed, [], 4, 'seed-nogoals')
    expect(quest.length).toBeGreaterThan(0)
  })

  it('returns nothing for an empty library', () => {
    expect(dailyQuest([], ['job'], 4, 'seed')).toEqual([])
  })
})

describe('shareQuestUrl', () => {
  it('encodes the seed as a query param', () => {
    const url = shareQuestUrl('2026-05-04::abc', 'https://dailygame.app/')
    expect(url).toBe('https://dailygame.app/?quest=2026-05-04%3A%3Aabc')
  })
})

describe('readQuestSeed', () => {
  it('reads the seed back', () => {
    expect(readQuestSeed('?quest=2026-05-04%3A%3Aabc')).toBe('2026-05-04::abc')
  })

  it('ignores an empty or missing param', () => {
    expect(readQuestSeed('?quest=')).toBeNull()
    expect(readQuestSeed('')).toBeNull()
  })
})
