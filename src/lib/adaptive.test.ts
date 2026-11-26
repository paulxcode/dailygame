import { describe, it, expect } from 'vitest'
import { growSize, missedDays, shrinkSize, shrinkSuggestion, MISSES_BEFORE_SHRINK } from './adaptive'

describe('shrinkSize', () => {
  it('steps down the ladder', () => {
    expect(shrinkSize('big')).toBe('medium')
    expect(shrinkSize('medium')).toBe('small')
  })

  it('stops at small', () => {
    expect(shrinkSize('small')).toBeNull()
  })
})

describe('growSize', () => {
  it('steps back up', () => {
    expect(growSize('small')).toBe('medium')
    expect(growSize('big')).toBeNull()
  })
})

describe('missedDays', () => {
  it('counts the days between the anchor and today', () => {
    expect(missedDays(null, '2026-05-01', '2026-05-04')).toBe(2)
    expect(missedDays('2026-05-02', '2026-05-01', '2026-05-04')).toBe(1)
  })

  it('is zero for a task created today', () => {
    expect(missedDays(null, '2026-05-04', '2026-05-04')).toBe(0)
  })
})

describe('shrinkSuggestion', () => {
  it('needs two misses before suggesting', () => {
    expect(shrinkSuggestion('big', MISSES_BEFORE_SHRINK - 1)).toBeNull()
  })

  it('suggests one step down for a big task', () => {
    const s = shrinkSuggestion('big', 2)
    expect(s?.size).toBe('medium')
    expect(s?.xp).toBe(10)
  })

  it('never suggests for a small task', () => {
    expect(shrinkSuggestion('small', 10)).toBeNull()
  })
})
