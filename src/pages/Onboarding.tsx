import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { pickDailyTasks } from '../lib/pickDailyTasks'
import { starterTasks } from '../lib/starterTasks'
import { getRandomReminders, setRandomReminders } from '../lib/prefs'
import { sendReminderSchedule } from '../lib/reminders'
import { GOALS } from '../lib/types'
import type { GoalTag, LibraryTask, Profile } from '../lib/types'

export default function Onboarding({ profile, onDone }: { profile: Profile; onDone: (p: Profile) => void }) {
  const [goals, setGoals] = useState<GoalTag[]>([])
  const [goalHint, setGoalHint] = useState<string | null>(null)
  const [perDay, setPerDay] = useState(5)
  const [randomReminders, setRandomRemindersState] = useState(getRandomReminders())
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  function toggleGoal(tag: GoalTag) {
    setGoals((g) => (g.includes(tag) ? g.filter((x) => x !== tag) : [...g, tag]))
    setGoalHint(GOALS.find((g) => g.tag === tag)?.blurb ?? null)
  }

  async function saveRandomPref(on: boolean) {
    setRandomRemindersState(on)
    setRandomReminders(on)
    sendReminderSchedule(profile)
  }

  async function submit(seed: boolean) {
    if (seed && goals.length === 0) {
      setError('Pick at least one, or skip and choose later in your profile.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      if (seed) {
        const { data: library, error: libError } = await supabase
          .from('task_library')
          .select('*')
          .in('goal_tag', goals)
        if (libError) throw libError

        const rows = (library ?? []) as LibraryTask[]
        const local = starterTasks(goals).filter(
          (task) => !rows.some((row) => row.title.toLowerCase() === task.title.toLowerCase()),
        )
        const chosen = pickDailyTasks([...rows, ...local], goals, perDay)
        if (chosen.length === 0) throw new Error('No tasks available for the selected goals.')

        const { error: insertError } = await supabase.from('tasks').insert(
          chosen.map((t) => ({
            user_id: profile.id,
            title: t.title,
            size: t.size,
            xp: t.xp,
            kind: 'recurring' as const,
            goal_tag: t.goal_tag,
            description: t.description ?? null,
          })),
        )
        if (insertError) throw insertError
      }

      const { data: updated, error: updateError } = await supabase
        .from('profiles')
        .update({ goals: seed ? goals : [], onboarded: true })
        .eq('id', profile.id)
        .select('*')
        .single()
      if (updateError) throw updateError
      sendReminderSchedule(updated as Profile)
      onDone(updated as Profile)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  const goalButton = (active: boolean) =>
    `border-2 px-3 py-2 text-left text-base transition-colors ${
      active
        ? 'border-black bg-indigo-600 text-white shadow-[2px_2px_0_#000]'
        : 'border-[var(--arcade-border)] bg-[var(--arcade-panel-2)] text-slate-300 hover:border-[var(--arcade-border-hot)]'
    }`

  return (
    <div className="relative flex min-h-screen items-center justify-center p-6">
      <div className="scanlines" aria-hidden="true" />
      <div className="arcade-card arcade-card-hot page-enter w-full max-w-lg space-y-6 p-6">
        <div className="space-y-2 border-b-2 border-[var(--arcade-border)] pb-3">
          <h1 className="pixel glow-cyan text-[14px] text-cyan-300">WELCOME, PLAYER</h1>
          <p className="text-sm text-slate-400">
            Pick what you want to improve. We'll build your daily tasks from it.
          </p>
          <p className="text-sm text-slate-500">
            All of it is optional — take one, take six, or skip and set it up later from your
            profile card.
          </p>
        </div>

        <div>
          <p className="mb-2 text-sm text-slate-400">Goals</p>
          <div className="grid grid-cols-2 gap-2">
            {GOALS.map((g) => (
              <button
                key={g.tag}
                type="button"
                aria-pressed={goals.includes(g.tag)}
                onClick={() => toggleGoal(g.tag)}
                className={goalButton(goals.includes(g.tag))}
              >
                {g.label}
              </button>
            ))}
          </div>
          <p className="mt-2 min-h-[2.5rem] text-sm leading-snug text-slate-400">
            {goalHint ?? 'Pick what you actually want to change, not what sounds impressive.'}
          </p>
        </div>

        <div>
          <p className="mb-2 text-sm text-slate-400">Tasks per day</p>
          <div className="flex gap-2">
            {[3, 5, 7].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={perDay === n}
                onClick={() => setPerDay(n)}
                className={`flex-1 px-3 py-2 text-base transition-colors ${goalButton(perDay === n)}`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="flex items-start gap-2 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={randomReminders}
              onChange={(e) => saveRandomPref(e.target.checked)}
              className="mt-1"
            />
            <span>
              Ping me at random points through the day
              <span className="block text-xs text-slate-500">
                A few surprise nudges between 8am and 9pm. Optional, and easy to turn off.
              </span>
            </span>
          </label>
        </div>

        {error && <p className="pixel text-[8px] leading-relaxed text-rose-400">{error}</p>}

        <button
          onClick={() => submit(true)}
          disabled={busy}
          className="arcade-btn w-full bg-indigo-600 px-3 py-3 text-white"
        >
          {busy ? 'Building your plan…' : 'Start'}
        </button>
        <button
          onClick={() => submit(false)}
          disabled={busy}
          className="pixel w-full text-[8px] uppercase text-slate-500 hover:text-[var(--arcade-cyan)]"
        >
          Skip for now — I'll pick later
        </button>
      </div>
    </div>
  )
}
