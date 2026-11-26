export type StreakResult = { current: number; longest: number }

export function nextStreak(
  lastDate: string | null,
  today: string,
  current: number,
  longest: number,
): StreakResult {
  let next: number
  if (lastDate === today) {
    next = current
  } else if (lastDate === dayBefore(today)) {
    next = current + 1
  } else {
    next = 1
  }
  return { current: next, longest: Math.max(longest, next) }
}

function dayBefore(isoDate: string): string {
  const d = new Date(isoDate + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() - 1)
  return d.toISOString().slice(0, 10)
}
