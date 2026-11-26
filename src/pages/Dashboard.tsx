import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { GOALS } from '../lib/types'
import type { GoalTag, Profile, Task } from '../lib/types'
import { mondayISO, todayISO } from '../lib/dates'
import { tasksDueToday } from '../lib/tasks'
import { levelForXp } from '../lib/leveling'
import { achievements, newlyUnlocked } from '../lib/achievements'
import { nextSeasonTierXp, seasonTier, seasonWindow, seasonXpFrom } from '../lib/season'
import { claimAchievements, fetchAchievementUnlocks } from '../lib/api'
import type { AchievementUnlocks } from '../lib/api'
import XpBar from '../components/XpBar'
import LeagueCard from '../components/LeagueCard'
import BossCard from '../components/BossCard'
import { TrophyIcon } from '../components/Icons'

type CompletionRow = { task_id: string; completed_on: string; xp_awarded: number }

const RING_R = 42
const RING_C = 2 * Math.PI * RING_R

export default function Dashboard({
  profile,
  onGoToToday,
}: {
  profile: Profile
  onGoToToday: () => void
}) {
  const today = todayISO()
  const [tasks, setTasks] = useState<Task[]>([])
  const [doneIds, setDoneIds] = useState<Set<string>>(new Set())
  const [weekXp, setWeekXp] = useState<Record<string, number>>({})
  const [goalXp, setGoalXp] = useState<Record<string, number>>({})
  const [totalTasks, setTotalTasks] = useState(0)
  const [seasonXp, setSeasonXp] = useState(0)
  const [unlocks, setUnlocks] = useState<AchievementUnlocks>({})
  const [weekSummary, setWeekSummary] = useState({
    xp: 0,
    tasks: 0,
    days: 0,
    rate: 0,
    bestDay: '',
    bestXp: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const season = seasonWindow(today)
    const days: string[] = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      days.push(todayISO(d))
    }
    const since = season.start < days[0] ? season.start : days[0]

    async function load() {
      setLoading(true)
      setError(null)
      try {
        const [tasksRes, rowsRes, todayRes, countRes, stored] = await Promise.all([
          supabase.from('tasks').select('*').eq('user_id', profile.id),
          supabase
            .from('completions')
            .select('task_id, completed_on, xp_awarded')
            .eq('user_id', profile.id)
            .gte('completed_on', since),
          supabase
            .from('completions')
            .select('task_id')
            .eq('user_id', profile.id)
            .eq('completed_on', today),
          supabase
            .from('completions')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', profile.id),
          fetchAchievementUnlocks(),
        ])
        if (cancelled) return
        if (tasksRes.error) throw tasksRes.error
        if (rowsRes.error) throw rowsRes.error
        if (todayRes.error) throw todayRes.error
        if (countRes.error) throw countRes.error

        const allTasks = (tasksRes.data ?? []) as Task[]
        const rows = (rowsRes.data ?? []) as CompletionRow[]
        const taskGoal = new Map(allTasks.map((t) => [t.id, t.goal_tag]))
        const weekStart = mondayISO()

        const byDay: Record<string, number> = {}
        for (const d of days) byDay[d] = 0
        const byGoal: Record<string, number> = {}
        for (const g of profile.goals) byGoal[g] = 0

        const weekRows = rows.filter((c) => c.completed_on >= weekStart)
        for (const c of weekRows) {
          const xp = Number(c.xp_awarded) || 0
          if (c.completed_on in byDay) byDay[c.completed_on] += xp
          const g = taskGoal.get(c.task_id)
          if (g && g in byGoal) byGoal[g] += xp
        }

        const elapsed = ((new Date().getDay() + 6) % 7) + 1
        const activeDays = new Set(weekRows.map((c) => c.completed_on))
        let weekTotalXp = 0
        for (const c of weekRows) weekTotalXp += Number(c.xp_awarded) || 0
        let bestDay = ''
        let bestXp = 0
        for (const d of days) {
          if (d < weekStart) continue
          const xp = byDay[d] ?? 0
          if (xp > bestXp) {
            bestXp = xp
            bestDay = d
          }
        }

        setTasks(allTasks.filter((t) => t.active))
        setDoneIds(
          new Set(((todayRes.data ?? []) as { task_id: string }[]).map((c) => c.task_id)),
        )
        setWeekXp(byDay)
        setGoalXp(byGoal)
        setTotalTasks(countRes.count ?? 0)
        setSeasonXp(seasonXpFrom(rows, season.start))
        setWeekSummary({
          xp: weekTotalXp,
          tasks: weekRows.length,
          days: activeDays.size,
          rate: Math.round((activeDays.size / elapsed) * 100),
          bestDay,
          bestXp,
        })

        const due = tasksDueToday(allTasks.filter((t) => t.active), today)
        const doneToday = new Set(
          ((todayRes.data ?? []) as { task_id: string }[]).map((c) => c.task_id),
        )
        const completeToday = due.length > 0 && due.every((t) => doneToday.has(t.id))
        const badges = achievements({
          xp: profile.xp_total,
          level: levelForXp(profile.xp_total),
          longestStreak: profile.longest_streak,
          totalTasks: countRes.count ?? 0,
          perfectToday: completeToday,
        })
        setUnlocks(stored)
        const fresh = newlyUnlocked(badges, stored)
        if (fresh.length > 0) {
          const merged = await claimAchievements(fresh.map((b) => b.id))
          if (!cancelled && Object.keys(merged).length > 0) setUnlocks(merged)
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Could not load dashboard')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.id, today])

  if (loading) {
    return <p className="arcade-card pixel blink p-4 text-[8px] text-cyan-300">LOADING HUD…</p>
  }

  const days: string[] = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    days.push(todayISO(d))
  }

  const season = seasonWindow(today)
  const seasonNext = nextSeasonTierXp(seasonXp)
  const due = tasksDueToday(tasks, today)
  const total = due.length
  const doneCount = due.filter((t) => doneIds.has(t.id)).length
  const pct = total ? Math.round((doneCount / total) * 100) : 0
  const nextUp = due.filter((t) => !doneIds.has(t.id)).slice(0, 3)
  const maxWeek = Math.max(1, ...days.map((d) => weekXp[d] ?? 0))
  const goals = profile.goals.length ? profile.goals : GOALS.map((g) => g.tag)
  const maxGoal = Math.max(1, ...goals.map((g) => goalXp[g] ?? 0))
  const complete = total > 0 && doneCount === total
  const badges = achievements({
    xp: profile.xp_total,
    level: levelForXp(profile.xp_total),
    longestStreak: profile.longest_streak,
    totalTasks,
    perfectToday: complete,
  })

  return (
    <div className="space-y-4">
      {error && (
        <p className="border-2 border-rose-800 bg-rose-950 px-3 py-2 text-sm text-rose-300">{error}</p>
      )}

      <div className="arcade-card flex flex-wrap items-center justify-between gap-2 p-3">
        <span className="pixel text-[8px] uppercase text-[var(--arcade-cyan)]">
          Season {season.index} · {seasonTier(seasonXp)}
        </span>
        <span className="pixel text-[8px] uppercase text-slate-400">
          {seasonXp} XP{seasonNext ? ` / ${seasonNext}` : ' · max'}
        </span>
      </div>
      <div className="h-2 border border-[var(--arcade-border)] bg-[#0a1122]">
        <div
          className="h-full bg-indigo-500"
          style={{
            width: `${Math.min(100, Math.round((seasonXp / (seasonNext ?? (seasonXp || 1))) * 100))}%`,
          }}
        />
      </div>
      <p className="pixel text-[8px] uppercase text-slate-400">
        Season resets in {season.daysLeft} day{season.daysLeft === 1 ? '' : 's'} · level stays, rank
        restarts
      </p>

      <div className="grid gap-3 sm:grid-cols-[auto_1fr]">
        <div className="arcade-card flex flex-col items-center gap-2 p-4">
          <div className="relative h-32 w-32">
            <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
              <circle cx="50" cy="50" r={RING_R} fill="none" stroke="#1e293b" strokeWidth="10" />
              <circle
                cx="50"
                cy="50"
                r={RING_R}
                fill="none"
                stroke={complete ? '#fbbf24' : '#34d399'}
                strokeWidth="10"
                strokeDasharray={RING_C}
                strokeDashoffset={RING_C * (1 - pct / 100)}
                style={{
                  filter: 'drop-shadow(0 0 6px rgba(52,211,153,0.8))',
                  transition: 'stroke-dashoffset 700ms steps(12)',
                }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="pixel text-[18px] text-white">{pct}%</span>
              <span className="pixel text-[8px] uppercase text-slate-400">today</span>
            </div>
          </div>
          <p className="pixel text-[8px] text-slate-300">
            {doneCount}/{total} DONE
          </p>
        </div>

        <div className="space-y-3">
          <XpBar xp={profile.xp_total} />
          <div className="grid grid-cols-2 gap-2">
            <Tile label="Streak" value={profile.current_streak} accent="text-orange-300" />
            <Tile label="Longest" value={profile.longest_streak} accent="text-emerald-300" />
          </div>
        </div>
      </div>

      <div className="arcade-card p-4">
        <p className="pixel mb-3 text-[8px] uppercase text-slate-400">Last 7 days · XP</p>
        <div className="flex items-end gap-2">
          {days.map((d) => {
            const xp = weekXp[d] ?? 0
            const h = Math.max(4, Math.round((xp / maxWeek) * 100))
            const isToday = d === today
            return (
              <div key={d} className="flex flex-1 flex-col items-center gap-1">
                <div className="flex h-24 w-full items-end">
                  <div
                    className={`w-full ${isToday ? 'bg-amber-400' : 'bg-cyan-500'} ${
                      xp > 0 ? 'shadow-[0_0_8px_rgba(34,211,238,0.5)]' : 'opacity-40'
                    }`}
                    style={{ height: `${h}%` }}
                    title={`${d}: ${xp} XP`}
                  />
                </div>
                <span className="pixel text-[8px] uppercase text-slate-400">
                  {new Date(`${d}T00:00:00`).toLocaleDateString('en', { weekday: 'short' })}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <BossCard
          goals={goals}
          xpByGoal={goalXp as Partial<Record<GoalTag, number>>}
          onGoToToday={onGoToToday}
        />
        <LeagueCard weekXp={weekSummary.xp} />
      </div>

      <div className="arcade-card p-4">
        <p className="pixel mb-2 text-[8px] uppercase text-slate-400">Weekly review</p>
        {weekSummary.tasks === 0 ? (
          <p className="text-sm text-slate-400">
            No XP yet this week. Knock out one task to start the review.
          </p>
        ) : (
          <>
            <p className="text-sm text-slate-300">
              You earned <span className="text-amber-300">{weekSummary.xp} XP</span> across{' '}
              {weekSummary.tasks} task(s) on {weekSummary.days} day(s).
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="border-2 border-[var(--arcade-border)] bg-[var(--arcade-panel-2)] p-2">
                <p className="pixel text-[8px] uppercase text-slate-400">Consistency</p>
                <p className="pixel mt-1 text-[14px] text-[var(--arcade-cyan)]">
                  {weekSummary.rate}%
                </p>
              </div>
              <div className="border-2 border-[var(--arcade-border)] bg-[var(--arcade-panel-2)] p-2">
                <p className="pixel text-[8px] uppercase text-slate-400">Best day</p>
                <p className="pixel mt-1 text-[14px] text-amber-300">
                  {weekSummary.bestDay
                    ? new Date(`${weekSummary.bestDay}T00:00:00`).toLocaleDateString('en', {
                        weekday: 'short',
                      })
                    : '—'}
                </p>
                <p className="pixel text-[8px] uppercase text-slate-400">{weekSummary.bestXp} XP</p>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="arcade-card p-4">
        <p className="pixel mb-3 text-[8px] uppercase text-slate-400">Goals · XP this week</p>
        <div className="space-y-3">
          {goals.map((g) => {
            const xp = goalXp[g] ?? 0
            const w = Math.round((xp / maxGoal) * 100)
            const label = GOALS.find((x) => x.tag === g)?.label ?? g
            return (
              <div key={g}>
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-sm text-slate-300">{label}</span>
                  <span className="pixel text-[8px] text-amber-300">{xp} XP</span>
                </div>
                <div className="h-3 border-2 border-[var(--arcade-border)] bg-[#0a1122]">
                  <div className="h-full bg-indigo-500" style={{ width: `${w}%` }} />
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="arcade-card p-4">
        <p className="pixel mb-3 flex items-center gap-2 text-[8px] uppercase text-slate-400">
          <TrophyIcon className="h-3 w-3" />
          Achievements
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {badges.map((b) => {
            const unlockedOn = unlocks[b.id]
            return (
              <div
                key={b.id}
                className={`border-2 p-2 text-center ${
                  b.unlocked
                    ? 'border-amber-400 bg-amber-950/40 shadow-[0_0_10px_rgba(251,191,36,0.35)]'
                    : 'border-[var(--arcade-border)] bg-[var(--arcade-panel-2)] opacity-70'
                }`}
              >
                <p
                  className={`pixel text-[8px] uppercase ${b.unlocked ? 'text-amber-300' : 'text-slate-400'}`}
                >
                  {b.label}
                </p>
                <p className="mt-1 text-xs leading-tight text-slate-400">
                  {unlockedOn
                    ? `Unlocked ${new Date(unlockedOn).toLocaleDateString('en', {
                        month: 'short',
                        day: 'numeric',
                      })}`
                    : b.hint}
                </p>
              </div>
            )
          })}
        </div>
      </div>

      <div className="arcade-card space-y-3 p-4">
        <p className="pixel text-[8px] uppercase text-slate-400">Next up</p>
        {nextUp.length === 0 ? (
          <p className="text-sm text-emerald-300">
            {total > 0 ? 'All done today. Legend!' : 'No tasks today.'}
          </p>
        ) : (
          <ul className="space-y-2">
            {nextUp.map((t) => (
              <li
                key={t.id}
                className="flex items-center justify-between border-2 border-[var(--arcade-border)] bg-[var(--arcade-panel-2)] px-3 py-2 text-sm"
              >
                <span>{t.title}</span>
                <span className="pixel text-[8px] text-amber-300">+{t.xp}</span>
              </li>
            ))}
          </ul>
        )}
        <button onClick={onGoToToday} className="arcade-btn w-full bg-indigo-600 px-3 py-3 text-white">
          Go to Today
        </button>
      </div>
    </div>
  )
}

function Tile({ label, value, accent }: { label: string; value: number; accent: string }) {
  return (
    <div className="arcade-card p-3">
      <p className="pixel text-[8px] uppercase text-slate-400">{label}</p>
      <p className={`pixel mt-2 text-[16px] ${accent}`}>{value}</p>
    </div>
  )
}
