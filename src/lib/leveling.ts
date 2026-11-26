export type TaskSize = 'small' | 'medium' | 'big'

export const XP_BY_SIZE: Record<TaskSize, number> = {
  small: 5,
  medium: 10,
  big: 20,
}

export function xpForSize(size: TaskSize): number {
  return XP_BY_SIZE[size]
}

export function xpForLevel(level: number): number {
  if (level <= 1) return 0
  return (100 * level * (level - 1)) / 2
}

export function levelForXp(xp: number): number {
  if (!Number.isFinite(xp) || xp <= 0) return 1
  let level = 1
  while (xpForLevel(level + 1) <= xp) level++
  return level
}

export function rankForLevel(level: number): string {
  if (level >= 16) return 'MYTHIC'
  if (level >= 12) return 'LEGEND'
  if (level >= 8) return 'CHAMPION'
  if (level >= 5) return 'GRINDER'
  if (level >= 3) return 'CONTENDER'
  return 'ROOKIE'
}

export type LevelProgress = { level: number; into: number; span: number; pct: number }

export function levelProgress(xp: number): LevelProgress {
  const level = levelForXp(xp)
  const floor = xpForLevel(level)
  const ceil = xpForLevel(level + 1)
  const span = ceil - floor
  const into = Math.max(0, xp - floor)
  const pct = span <= 0 ? 0 : Math.max(0, Math.min(100, Math.round((into / span) * 100)))
  return { level, into, span, pct }
}
