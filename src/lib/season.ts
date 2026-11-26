export const SEASON_DAYS = 28
export const SEASON_EPOCH = '2026-01-05'

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export function dayDiff(fromISO: string, toISO: string): number {
  const a = Date.parse(`${fromISO}T00:00:00Z`)
  const b = Date.parse(`${toISO}T00:00:00Z`)
  return Math.round((b - a) / 86400000)
}

export function seasonIndex(dateISO: string): number {
  return Math.floor(dayDiff(SEASON_EPOCH, dateISO) / SEASON_DAYS) + 1
}

export type SeasonWindow = {
  index: number
  start: string
  end: string
  dayOfSeason: number
  daysLeft: number
}

export function seasonWindow(dateISO: string): SeasonWindow {
  const index = seasonIndex(dateISO)
  const offset = dayDiff(SEASON_EPOCH, dateISO) - (index - 1) * SEASON_DAYS
  return {
    index,
    start: addDays(SEASON_EPOCH, (index - 1) * SEASON_DAYS),
    end: addDays(SEASON_EPOCH, index * SEASON_DAYS - 1),
    dayOfSeason: offset + 1,
    daysLeft: Math.max(0, SEASON_DAYS - offset - 1),
  }
}

const SEASON_TIERS: { min: number; label: string }[] = [
  { min: 1200, label: 'MYTHIC' },
  { min: 800, label: 'CHAMPION' },
  { min: 500, label: 'DIAMOND' },
  { min: 300, label: 'GOLD' },
  { min: 150, label: 'SILVER' },
  { min: 0, label: 'BRONZE' },
]

export function seasonTier(seasonXp: number): string {
  return SEASON_TIERS.find((t) => seasonXp >= t.min)?.label ?? 'BRONZE'
}

export function nextSeasonTierXp(seasonXp: number): number | null {
  const higher = [...SEASON_TIERS].reverse().find((t) => t.min > seasonXp)
  return higher ? higher.min : null
}

export function seasonXpFrom(
  completions: { completed_on: string; xp_awarded: number }[],
  startISO: string,
): number {
  let xp = 0
  for (const row of completions) {
    if (row.completed_on >= startISO) xp += Number(row.xp_awarded) || 0
  }
  return xp
}
