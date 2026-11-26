export type AchievementStats = {
  xp: number
  level: number
  longestStreak: number
  totalTasks: number
  perfectToday: boolean
}

export type Achievement = {
  id: string
  label: string
  hint: string
  unlocked: boolean
  progress: number
  target: number
}

export function achievements(s: AchievementStats): Achievement[] {
  const at = (value: number, target: number) => ({
    progress: Math.min(value, target),
    target,
  })
  return [
    { id: 'first', label: 'First Blood', hint: 'Complete 1 task', ...at(s.totalTasks, 1), unlocked: s.totalTasks >= 1 },
    { id: 'streak7', label: 'Week Warrior', hint: '7-day streak', ...at(s.longestStreak, 7), unlocked: s.longestStreak >= 7 },
    { id: 'streak30', label: 'Iron Will', hint: '30-day streak', ...at(s.longestStreak, 30), unlocked: s.longestStreak >= 30 },
    { id: 'level5', label: 'Level 5', hint: 'Reach level 5', ...at(s.level, 5), unlocked: s.level >= 5 },
    { id: 'level10', label: 'Level 10', hint: 'Reach level 10', ...at(s.level, 10), unlocked: s.level >= 10 },
    { id: 'tasks100', label: 'Centurion', hint: 'Complete 100 tasks', ...at(s.totalTasks, 100), unlocked: s.totalTasks >= 100 },
    { id: 'xp1000', label: 'High Score', hint: 'Earn 1,000 XP', ...at(s.xp, 1000), unlocked: s.xp >= 1000 },
    { id: 'perfect', label: 'Perfect Day', hint: 'Finish all today', ...at(s.perfectToday ? 1 : 0, 1), unlocked: s.perfectToday },
  ]
}

export function unlockedIds(list: Achievement[]): string[] {
  return list.filter((a) => a.unlocked).map((a) => a.id)
}

export function newlyUnlocked(
  list: Achievement[],
  stored: Record<string, string>,
): Achievement[] {
  return list.filter((a) => a.unlocked && !(a.id in stored))
}
