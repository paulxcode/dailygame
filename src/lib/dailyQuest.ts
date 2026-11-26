import type { GoalTag, LibraryTask } from './types'
import type { TaskSize } from './leveling'

export type QuestItem = Pick<LibraryTask, 'id' | 'goal_tag' | 'title' | 'size' | 'xp' | 'description'>

export function hashString(input: string): number {
  let h = 2166136261
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function seededRng(seed: string): () => number {
  let a = hashString(seed)
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function globalQuestSeed(dateISO: string): string {
  return `dailyquest::${dateISO}`
}

export function questSizePlan(level: number): { count: number; sizes: TaskSize[] } {
  if (level >= 9) return { count: 5, sizes: ['small', 'medium', 'big'] }
  if (level >= 5) return { count: 4, sizes: ['small', 'medium', 'big'] }
  if (level >= 3) return { count: 3, sizes: ['small', 'medium', 'big'] }
  return { count: 3, sizes: ['small', 'medium'] }
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = out[i]
    out[i] = out[j]
    out[j] = tmp
  }
  return out
}

export function dailyQuest(
  library: QuestItem[],
  goals: GoalTag[],
  level: number,
  seed: string,
): QuestItem[] {
  const plan = questSizePlan(level)
  const rng = seededRng(seed)
  const pool = library.filter((t) => plan.sizes.includes(t.size))
  const wanted = goals.length > 0 ? goals : [...new Set(pool.map((t) => t.goal_tag))]
  const buckets = wanted.map((g) => shuffle(pool.filter((t) => t.goal_tag === g), rng))

  const chosen: QuestItem[] = []
  const seen = new Set<string>()
  let i = 0
  while (chosen.length < plan.count && buckets.some((b) => b.length > 0)) {
    const bucket = buckets[i % buckets.length]
    const item = bucket.shift()
    if (item && !seen.has(item.id)) {
      seen.add(item.id)
      chosen.push(item)
    }
    i++
  }
  return chosen
}

export function shareQuestUrl(seed: string, origin?: string): string {
  const base =
    origin ??
    (typeof window === 'undefined'
      ? ''
      : `${window.location.origin}${window.location.pathname}`)
  return `${base}?quest=${encodeURIComponent(seed)}`
}

export function readQuestSeed(search?: string): string | null {
  const query = search ?? (typeof window === 'undefined' ? '' : window.location.search)
  const value = new URLSearchParams(query).get('quest')
  return value && value.length > 0 ? value : null
}
