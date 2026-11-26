import type { TaskSize } from './leveling'
import { xpForSize } from './leveling'
import { dayDiff } from './season'

export const MISSES_BEFORE_SHRINK = 2
const LADDER: TaskSize[] = ['big', 'medium', 'small']

export function shrinkSize(size: TaskSize): TaskSize | null {
  const i = LADDER.indexOf(size)
  if (i < 0 || i === LADDER.length - 1) return null
  return LADDER[i + 1]
}

export function growSize(size: TaskSize): TaskSize | null {
  const i = LADDER.indexOf(size)
  if (i <= 0) return null
  return LADDER[i - 1]
}

export function missedDays(
  lastCompletedISO: string | null,
  createdISO: string,
  todayISO: string,
): number {
  const anchor = lastCompletedISO && lastCompletedISO > createdISO ? lastCompletedISO : createdISO
  return Math.max(0, dayDiff(anchor, todayISO) - 1)
}

export type ShrinkSuggestion = { size: TaskSize; xp: number; message: string }

export function shrinkSuggestion(size: TaskSize, misses: number): ShrinkSuggestion | null {
  if (misses < MISSES_BEFORE_SHRINK) return null
  const next = shrinkSize(size)
  if (!next) return null
  return {
    size: next,
    xp: xpForSize(next),
    message: `Two days missed. Downsize to ${next} (+${xpForSize(next)} XP)?`,
  }
}
