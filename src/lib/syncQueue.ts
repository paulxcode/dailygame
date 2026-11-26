export type QueuedOp =
  | { id: string; kind: 'complete'; taskId: string; profileId: string; bonus: number; at: string }
  | { id: string; kind: 'uncomplete'; taskId: string; profileId: string; at: string }

const KEY = 'dg_sync_queue'
const MAX_QUEUE = 100

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

function read(): QueuedOp[] {
  const store = storage()
  if (!store) return []
  try {
    const raw = store.getItem(KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (op): op is QueuedOp =>
        !!op && typeof op.id === 'string' && (op.kind === 'complete' || op.kind === 'uncomplete'),
    )
  } catch {
    return []
  }
}

function write(ops: QueuedOp[]) {
  const store = storage()
  if (!store) return
  try {
    store.setItem(KEY, JSON.stringify(ops.slice(-MAX_QUEUE)))
  } catch {
  }
}

export function pendingOps(): QueuedOp[] {
  return read()
}

export function enqueue(
  op: Omit<Extract<QueuedOp, { kind: 'complete' }>, 'id' | 'at'>,
): QueuedOp
export function enqueue(
  op: Omit<Extract<QueuedOp, { kind: 'uncomplete' }>, 'id' | 'at'>,
): QueuedOp
export function enqueue(op: Record<string, unknown>): QueuedOp {
  const entry = {
    ...op,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    at: new Date().toISOString(),
  } as QueuedOp
  write([...read(), entry])
  return entry
}

export function removeOp(id: string) {
  write(read().filter((op) => op.id !== id))
}

export function clearQueue() {
  write([])
}

export function isOfflineError(error: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true
  if (error instanceof TypeError) return true
  const message = error instanceof Error ? error.message : String(error ?? '')
  return /failed to fetch|network ?error|load failed|networkrequestfailed|fetch failed/i.test(
    message,
  )
}
