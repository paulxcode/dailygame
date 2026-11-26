import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearQueue, enqueue, isOfflineError, pendingOps, removeOp } from './syncQueue'

function stubStorage() {
  const map = new Map<string, string>()
  const store = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
    clear: () => map.clear(),
    key: (i: number) => [...map.keys()][i] ?? null,
    get length() {
      return map.size
    },
  }
  vi.stubGlobal('localStorage', store)
}

describe('syncQueue', () => {
  beforeEach(() => {
    stubStorage()
    clearQueue()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('queues an operation and returns it with an id', () => {
    const op = enqueue({ kind: 'complete', taskId: 't1', profileId: 'u1', bonus: 5 })
    expect(op.id).toBeTruthy()
    expect(pendingOps()).toHaveLength(1)
  })

  it('removes an operation by id', () => {
    const op = enqueue({ kind: 'complete', taskId: 't1', profileId: 'u1', bonus: 0 })
    removeOp(op.id)
    expect(pendingOps()).toHaveLength(0)
  })

  it('keeps order across multiple operations', () => {
    enqueue({ kind: 'complete', taskId: 'a', profileId: 'u1', bonus: 0 })
    enqueue({ kind: 'uncomplete', taskId: 'b', profileId: 'u1' })
    expect(pendingOps().map((o) => o.kind)).toEqual(['complete', 'uncomplete'])
  })

  it('caps the queue length', () => {
    for (let i = 0; i < 120; i++) {
      enqueue({ kind: 'complete', taskId: `t${i}`, profileId: 'u1', bonus: 0 })
    }
    expect(pendingOps()).toHaveLength(100)
  })

  it('survives a corrupt stored value', () => {
    localStorage.setItem('dg_sync_queue', 'not json')
    expect(pendingOps()).toEqual([])
  })
})

describe('isOfflineError', () => {
  it('detects fetch failures', () => {
    expect(isOfflineError(new TypeError('Failed to fetch'))).toBe(true)
    expect(isOfflineError(new Error('NetworkError when attempting to fetch resource.'))).toBe(true)
  })

  it('ignores application errors', () => {
    expect(isOfflineError(new Error('duplicate key value violates unique constraint'))).toBe(false)
  })

  it('treats a known-offline browser as offline', () => {
    vi.stubGlobal('navigator', { onLine: false })
    expect(isOfflineError(new Error('anything'))).toBe(true)
    vi.unstubAllGlobals()
  })
})
