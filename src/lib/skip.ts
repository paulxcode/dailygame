const PREFIX = 'dg_skipped:'

function store(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

function keyFor(day: string): string {
  return `${PREFIX}${day}`
}

export function skippedIds(day: string): Set<string> {
  const s = store()
  if (!s) return new Set()
  try {
    const raw = s.getItem(keyFor(day))
    const parsed: unknown = raw ? JSON.parse(raw) : []
    if (!Array.isArray(parsed)) return new Set()
    return new Set(parsed.filter((x): x is string => typeof x === 'string'))
  } catch {
    return new Set()
  }
}

function save(day: string, ids: Set<string>) {
  const s = store()
  if (!s) return
  try {
    if (ids.size === 0) s.removeItem(keyFor(day))
    else s.setItem(keyFor(day), JSON.stringify([...ids]))
    for (let i = s.length - 1; i >= 0; i--) {
      const key = s.key(i)
      if (key && key.startsWith(PREFIX) && key !== keyFor(day)) s.removeItem(key)
    }
  } catch {
  }
}

export function toggleSkip(day: string, taskId: string): boolean {
  const ids = skippedIds(day)
  const on = !ids.has(taskId)
  if (on) ids.add(taskId)
  else ids.delete(taskId)
  save(day, ids)
  return on
}

export function clearSkipped(day: string) {
  save(day, new Set())
}
