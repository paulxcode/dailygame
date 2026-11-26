import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clearSkipped, skippedIds, toggleSkip } from './skip'

function memoryStorage(): Storage {
  const map = new Map<string, string>()
  return {
    get length() {
      return map.size
    },
    clear: () => map.clear(),
    getItem: (k: string) => map.get(k) ?? null,
    key: (i: number) => [...map.keys()][i] ?? null,
    removeItem: (k: string) => {
      map.delete(k)
    },
    setItem: (k: string, v: string) => {
      map.set(k, String(v))
    },
  } as Storage
}

beforeEach(() => {
  vi.stubGlobal('localStorage', memoryStorage())
})

describe('skip today', () => {
  it('starts empty', () => {
    expect(skippedIds('2026-11-26').size).toBe(0)
  })

  it('toggles a task on and off', () => {
    expect(toggleSkip('2026-11-26', 'a')).toBe(true)
    expect(skippedIds('2026-11-26').has('a')).toBe(true)
    expect(toggleSkip('2026-11-26', 'a')).toBe(false)
    expect(skippedIds('2026-11-26').has('a')).toBe(false)
  })

  it('keeps skips separate per day', () => {
    toggleSkip('2026-11-26', 'a')
    expect(skippedIds('2026-11-27').has('a')).toBe(false)
  })

  it('restores everything with clearSkipped', () => {
    toggleSkip('2026-11-26', 'a')
    toggleSkip('2026-11-26', 'b')
    clearSkipped('2026-11-26')
    expect(skippedIds('2026-11-26').size).toBe(0)
  })

  it('ignores malformed storage', () => {
    localStorage.setItem('dg_skipped:2026-11-26', '{not json')
    expect(skippedIds('2026-11-26').size).toBe(0)
  })
})
