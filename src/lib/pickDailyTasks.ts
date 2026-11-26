import type { GoalTag, LibraryTask } from './types'

export function pickDailyTasks(library: LibraryTask[], goals: GoalTag[], perDay: number): LibraryTask[] {
  const buckets = goals.map((g) => library.filter((t) => t.goal_tag === g))
  const chosen: LibraryTask[] = []
  let i = 0
  while (chosen.length < perDay && buckets.some((b) => b.length > 0)) {
    const bucket = buckets[i % buckets.length]
    const item = bucket.shift()
    if (item) chosen.push(item)
    i++
  }
  return chosen
}
