import type { GoalTag } from './types'

export const BOSS_HP = 60

export type BossState = {
  goal: GoalTag
  hp: number
  damage: number
  remaining: number
  pct: number
  defeated: boolean
}

export function pickBossGoal(
  goals: GoalTag[],
  xpByGoal: Partial<Record<GoalTag, number>>,
): GoalTag | null {
  if (goals.length === 0) return null
  let pick = goals[0]
  let least = xpByGoal[pick] ?? 0
  for (const goal of goals) {
    const xp = xpByGoal[goal] ?? 0
    if (xp < least) {
      least = xp
      pick = goal
    }
  }
  return pick
}

export function bossState(
  goals: GoalTag[],
  xpByGoal: Partial<Record<GoalTag, number>>,
  hp = BOSS_HP,
): BossState | null {
  const goal = pickBossGoal(goals, xpByGoal)
  if (!goal) return null
  const damage = Math.max(0, xpByGoal[goal] ?? 0)
  return {
    goal,
    hp,
    damage,
    remaining: Math.max(0, hp - damage),
    pct: Math.min(100, Math.round((damage / hp) * 100)),
    defeated: damage >= hp,
  }
}
