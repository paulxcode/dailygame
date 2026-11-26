import type { GoalTag } from '../lib/types'
import { BOSS_HP, bossState } from '../lib/boss'
import { GOALS } from '../lib/types'
import { FlameIcon } from './Icons'

export default function BossCard({
  goals,
  xpByGoal,
  onGoToToday,
}: {
  goals: GoalTag[]
  xpByGoal: Partial<Record<GoalTag, number>>
  onGoToToday?: () => void
}) {
  const boss = bossState(goals, xpByGoal, BOSS_HP)
  if (!boss) return null
  const label = GOALS.find((g) => g.tag === boss.goal)?.label ?? boss.goal

  return (
    <div className="arcade-card p-4">
      <div className="flex items-center justify-between">
        <p className="pixel text-[8px] uppercase text-slate-400">Weekly boss</p>
        {boss.defeated && (
          <span className="pixel text-[8px] uppercase text-amber-300 glow-amber">Defeated</span>
        )}
      </div>
      <p className="pixel mt-2 flex items-center gap-2 text-[11px] uppercase text-rose-300">
        <FlameIcon className="h-4 w-4" />
        {label} boss
      </p>
      <p className="mt-1 text-sm text-slate-400">
        Your quietest goal this week. Earn {boss.hp} XP in {label.toLowerCase()} to clear it.
      </p>
      <div className="mt-3 h-3 border-2 border-[var(--arcade-border)] bg-[#0a1122]">
        <div
          className={`h-full ${boss.defeated ? 'bg-amber-400' : 'bg-rose-500'}`}
          style={{ width: `${boss.pct}%` }}
        />
      </div>
      <div className="mt-1 flex items-center justify-between">
        <span className="pixel text-[8px] uppercase text-slate-400">
          {boss.damage}/{boss.hp} XP
        </span>
        <span className="pixel text-[8px] uppercase text-slate-400">
          {boss.defeated ? 'CLEARED' : `${boss.remaining} TO GO`}
        </span>
      </div>
      {!boss.defeated && onGoToToday && (
        <button onClick={onGoToToday} className="arcade-btn mt-3 w-full bg-rose-700 px-3 py-2 text-white">
          Go fight it
        </button>
      )}
    </div>
  )
}
