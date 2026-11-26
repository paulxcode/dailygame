import type { Task } from './types'

const PIN_KEY = 'dg_pins'
const ORDER_KEY = 'dg_order'

function readIds(key: string): string[] {
  try {
    const raw = localStorage.getItem(key)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

function writeIds(key: string, ids: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(ids))
  } catch {
  }
}

export function pinnedIds(): Set<string> {
  return new Set(readIds(PIN_KEY))
}

export function togglePin(id: string): boolean {
  const set = new Set(readIds(PIN_KEY))
  const on = !set.has(id)
  if (on) set.add(id)
  else set.delete(id)
  writeIds(PIN_KEY, [...set])
  return on
}

export function moveTask(id: string, dir: -1 | 1, visibleIds: string[]) {
  const list = [...visibleIds]
  const idx = list.indexOf(id)
  const swap = idx + dir
  if (idx < 0 || swap < 0 || swap >= list.length) return
  ;[list[idx], list[swap]] = [list[swap], list[idx]]
  writeIds(ORDER_KEY, list)
}

export function sortTasks(tasks: Task[]): Task[] {
  const pins = pinnedIds()
  const order = readIds(ORDER_KEY)
  const rank = new Map(order.map((id, i) => [id, i]))
  return [...tasks].sort((a, b) => {
    const pa = pins.has(a.id) ? 0 : 1
    const pb = pins.has(b.id) ? 0 : 1
    if (pa !== pb) return pa - pb
    const ra = rank.get(a.id) ?? Infinity
    const rb = rank.get(b.id) ?? Infinity
    if (ra !== rb) return ra - rb
    return a.created_at.localeCompare(b.created_at)
  })
}
