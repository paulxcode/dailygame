import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { supabase } from '../lib/supabase'
import { GOALS } from '../lib/types'
import type { GoalTag, Profile, Task } from '../lib/types'
import { shiftISO, todayISO } from '../lib/dates'
import { tasksDueToday } from '../lib/tasks'
import { levelForXp, xpForSize } from '../lib/leveling'
import { effectsEnabled } from '../lib/effects'
import { playCoin, playLevelUp, soundEnabled } from '../lib/sfx'
import { comboBonus } from '../lib/combo'
import { getDailyTarget } from '../lib/prefs'
import { shieldsFor } from '../lib/shields'
import { pinnedIds, sortTasks } from '../lib/taskOrder'
import { completeTask, uncompleteTask, useShield } from '../lib/api'
import { dailyQuest, globalQuestSeed, readQuestSeed, shareQuestUrl } from '../lib/dailyQuest'
import type { QuestItem } from '../lib/dailyQuest'
import { missingQuestTasks, questTaskDrafts } from '../lib/questTasks'
import { missedDays, shrinkSuggestion } from '../lib/adaptive'
import { clearSkipped, skippedIds, toggleSkip } from '../lib/skip'
import TaskRow from '../components/TaskRow'
import XpBar from '../components/XpBar'
import AddTaskSheet from '../components/AddTaskSheet'
import EditTaskSheet from '../components/EditTaskSheet'
import FocusMode from '../components/FocusMode'
import DailyQuestCard from '../components/DailyQuestCard'
import ChallengeCard from '../components/ChallengeCard'
import { FlameIcon, ShieldIcon } from '../components/Icons'

const CONFETTI_COLORS = ['#22d3ee', '#6366f1', '#34d399', '#fbbf24', '#f472b6']

function burst(x: number, y: number, big = false) {
  confetti({
    particleCount: big ? 160 : 70,
    spread: big ? 120 : 70,
    startVelocity: big ? 46 : 32,
    gravity: 1.1,
    ticks: big ? 170 : 120,
    scalar: 1.1,
    origin: { x, y },
    shapes: ['square'],
    colors: CONFETTI_COLORS,
    disableForReducedMotion: true,
  })
}

function normalise(title: string): string {
  return title.trim().toLowerCase()
}

export default function Today({
  profile,
  onProfileChange,
}: {
  profile: Profile
  onProfileChange: (p: Profile) => void
}) {
  const [today, setToday] = useState(() => todayISO())
  const yesterday = shiftISO(-1)
  const [tasks, setTasks] = useState<Task[]>([])
  const [doneIds, setDoneIds] = useState<Set<string>>(new Set())
  const [library, setLibrary] = useState<QuestItem[]>([])
  const [quest, setQuest] = useState<QuestItem[]>([])
  const [lastDone, setLastDone] = useState<Map<string, string>>(new Map())
  const [busy, setBusy] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [levelUp, setLevelUp] = useState<number | null>(null)
  const [shake, setShake] = useState(false)
  const [showAdd, setShowAdd] = useState(false)
  const [editing, setEditing] = useState<Task | null>(null)
  const [focus, setFocus] = useState<Task | null>(null)
  const [undoTask, setUndoTask] = useState<{ task: Task; xp: number } | null>(null)
  const [combo, setCombo] = useState(0)
  const [query, setQuery] = useState('')
  const [goalFilter, setGoalFilter] = useState<GoalTag | 'all'>('all')
  const [hideDone, setHideDone] = useState(false)
  const [dismissedShrinks, setDismissedShrinks] = useState<Set<string>>(new Set())
  const [skipped, setSkipped] = useState<Set<string>>(() => skippedIds(today))
  const [target] = useState(() => getDailyTarget())
  const searchRef = useRef<HTMLInputElement>(null)
  const ensuredRef = useRef<string>('')
  const fxOn = effectsEnabled()
  const shields = shieldsFor(profile)
  const level = levelForXp(profile.xp_total)

  const atRisk =
    profile.current_streak > 0 &&
    !!profile.last_completed_date &&
    profile.last_completed_date < yesterday

  useEffect(() => {
    function schedule() {
      const now = new Date()
      const next = new Date(now)
      next.setHours(24, 0, 5, 0)
      return window.setTimeout(() => {
        setToday(todayISO())
        timer = schedule()
      }, next.getTime() - now.getTime())
    }
    let timer = schedule()
    function onVisible() {
      if (document.visibilityState === 'visible') setToday(todayISO())
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  async function load() {
    setLoading(true)
    try {
      const since = shiftISO(-14)
      const [taskRes, todayRes, histRes, libRes] = await Promise.all([
        supabase.from('tasks').select('*').eq('user_id', profile.id).eq('active', true),
        supabase
          .from('completions')
          .select('task_id, xp_awarded')
          .eq('user_id', profile.id)
          .eq('completed_on', today),
        supabase
          .from('completions')
          .select('task_id, completed_on')
          .eq('user_id', profile.id)
          .gte('completed_on', since),
        supabase.from('task_library').select('id, goal_tag, title, size, xp, description'),
      ])
      if (taskRes.error) {
        setError(taskRes.error.message)
        return
      }
      if (todayRes.error) {
        setError(todayRes.error.message)
        return
      }

      const allTasks = (taskRes.data ?? []) as Task[]
      setTasks(sortTasks(tasksDueToday(allTasks, today)))

      const awarded = new Map<string, number>()
      for (const c of todayRes.data ?? []) {
        awarded.set(c.task_id as string, Number(c.xp_awarded) || 0)
      }
      setDoneIds(new Set(awarded.keys()))

      const history = new Map<string, string>()
      for (const row of histRes.data ?? []) {
        const id = row.task_id as string
        const day = row.completed_on as string
        const prev = history.get(id)
        if (!prev || day > prev) history.set(id, day)
      }
      setLastDone(history)
      setLibrary((libRes.data ?? []) as QuestItem[])
    } finally {
      setLoading(false)
    }
  }

  async function refreshProfile() {
    const { data } = await supabase.from('profiles').select('*').eq('id', profile.id).single()
    if (data) onProfileChange(data as Profile)
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.id, today])

  useEffect(() => {
    setSkipped(skippedIds(today))
  }, [today])

  useEffect(() => {
    if (loading || library.length === 0) return
    const generated = dailyQuest(
      library,
      GOALS.map((g) => g.tag),
      level,
      globalQuestSeed(today),
    )
    setQuest(generated)
    const key = `${today}|${generated.map((g) => g.id).join(',')}`
    if (ensuredRef.current === key) return
    const missing = missingQuestTasks(generated, tasks, today)
    if (missing.length === 0) {
      ensuredRef.current = key
      return
    }
    ensuredRef.current = key
    supabase
      .from('tasks')
      .insert(questTaskDrafts(missing, profile.id, today))
      .select('*')
      .then(({ data, error: insertError }) => {
        if (insertError) return
        if (data) setTasks((prev) => sortTasks([...prev, ...(data as Task[])]))
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, library, tasks, today, profile.id, profile.goals, level])

  async function setDone(task: Task, makeDone: boolean, origin?: { x: number; y: number }) {
    if (busy) return
    const wasDone = doneIds.has(task.id)
    if (wasDone === makeDone) return
    if (!makeDone) setUndoTask(null)
    setBusy(task.id)
    setError(null)
    setNotice(null)

    const optimistic = new Set(doneIds)
    if (makeDone) optimistic.add(task.id)
    else optimistic.delete(task.id)
    setDoneIds(optimistic)
    setCombo(makeDone ? combo + 1 : 0)

    if (makeDone) {
      if (fxOn) burst(origin?.x ?? 0.5, origin?.y ?? 0.5)
      if (soundEnabled()) playCoin()
    }

    try {
      const beforeLevel = levelForXp(profile.xp_total)
      const result = makeDone
        ? await completeTask(task, combo, profile)
        : await uncompleteTask(task, profile, task.xp + comboBonus(combo))
      const updated = result.profile
      onProfileChange(updated)
      if (result.queued) {
        setNotice('Offline — saved on this device and will sync when you reconnect.')
      }

      if (makeDone) {
        setUndoTask({ task, xp: task.xp + comboBonus(combo) })
        const afterLevel = levelForXp(updated.xp_total)
        if (afterLevel > beforeLevel) {
          setLevelUp(afterLevel)
          if (soundEnabled()) playLevelUp()
          if (fxOn) {
            setShake(true)
            burst(0.5, 0.45, true)
            burst(0.2, 0.5)
            burst(0.8, 0.5)
            window.setTimeout(() => setShake(false), 460)
          }
          window.setTimeout(() => setLevelUp(null), 2600)
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
      setUndoTask(null)
      setCombo(0)
      await Promise.all([load(), refreshProfile()])
    } finally {
      setBusy(null)
    }
  }

  function toggle(task: Task, e: React.MouseEvent<HTMLButtonElement>) {
    const x = e.clientX || e.clientY ? e.clientX / window.innerWidth : 0.5
    const y = e.clientX || e.clientY ? e.clientY / window.innerHeight : 0.5
    setDone(task, !doneIds.has(task.id), { x, y })
  }

  function taskForQuest(item: QuestItem): Task | undefined {
    return tasks.find(
      (t) => t.due_date === today && normalise(t.title) === normalise(item.title),
    )
  }

  function questIsDone(item: QuestItem): boolean {
    const task = taskForQuest(item)
    return task ? doneIds.has(task.id) : false
  }

  async function completeQuestItem(item: QuestItem) {
    if (busy) return
    const existing = taskForQuest(item)
    if (existing) {
      if (skipped.has(existing.id)) {
        toggleSkip(today, existing.id)
        setSkipped(skippedIds(today))
      }
      await setDone(existing, true, { x: 0.5, y: 0.5 })
      return
    }
    setBusy('quest')
    setError(null)
    try {
      const { data, error: insertError } = await supabase
        .from('tasks')
        .insert(questTaskDrafts([item], profile.id, today))
        .select('*')
        .single()
      if (insertError) throw insertError
      const created = data as Task
      setTasks((prev) => sortTasks([...prev, created]))
      setBusy(null)
      await setDone(created, true, { x: 0.5, y: 0.5 })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setBusy(null)
    }
  }

  async function shareQuest() {
    const url = shareQuestUrl(
      globalQuestSeed(today),
      `${window.location.origin}${window.location.pathname}`,
    )
    const text = "Today's dailygame quest — same seed, same quest."
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'dailygame', text, url })
        return
      } catch {
        return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      setNotice('Quest link copied to clipboard.')
    } catch {
      setNotice(url)
    }
  }

  function undo() {
    if (!undoTask) return
    setDone(undoTask.task, false)
    setUndoTask(null)
  }

  async function applyShield() {
    if (shields <= 0) return
    setBusy('shield')
    setError(null)
    try {
      const updated = await useShield()
      onProfileChange(updated)
      if (soundEnabled()) playCoin()
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setBusy(null)
    }
  }

  function missesFor(task: Task): number {
    return missedDays(lastDone.get(task.id) ?? null, task.created_at.slice(0, 10), today)
  }

  function skipForToday(task: Task) {
    toggleSkip(today, task.id)
    setSkipped(skippedIds(today))
    setEditing(null)
    setNotice(`“${task.title}” is resting until tomorrow. No XP, no nagging.`)
  }

  function restoreSkipped() {
    clearSkipped(today)
    setSkipped(new Set())
    setNotice('Skipped tasks are back on the list.')
  }

  async function applyShrink(task: Task, size: Task['size']) {
    setBusy(task.id)
    setError(null)
    try {
      const { error: updateError } = await supabase
        .from('tasks')
        .update({ size, xp: xpForSize(size) })
        .eq('id', task.id)
      if (updateError) throw updateError
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, size, xp: xpForSize(size) } : t)),
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setBusy(null)
    }
  }

  const [challengeSeed, setChallengeSeed] = useState<string | null>(null)

  useEffect(() => {
    const incoming = readQuestSeed()
    if (incoming && incoming === globalQuestSeed(today)) {
      setNotice('Same quest as your friend — clear the set today.')
      setChallengeSeed(incoming)
    }
  }, [today])

  useEffect(() => {
    if (!undoTask) return
    const t = window.setTimeout(() => setUndoTask(null), 5000)
    return () => window.clearTimeout(t)
  }, [undoTask])

  useEffect(() => {
    if (!notice) return
    const t = window.setTimeout(() => setNotice(null), 4000)
    return () => window.clearTimeout(t)
  }, [notice])

  const activeTasks = tasks.filter((t) => !skipped.has(t.id))
  const skippedCount = tasks.length - activeTasks.length
  const pending = activeTasks.filter((t) => !doneIds.has(t.id)).length
  const nextPending = activeTasks.find((t) => !doneIds.has(t.id))?.title ?? ''
  const doneCount = activeTasks.length - pending
  const dayCleared = !loading && activeTasks.length > 0 && pending === 0
  const targetHit = doneCount >= target
  const targetPct = Math.min(100, Math.round((doneCount / target) * 100))
  const pins = pinnedIds()

  const q = query.trim().toLowerCase()
  const visibleTasks = tasks.filter(
    (t) =>
      !skipped.has(t.id) &&
      (!hideDone || !doneIds.has(t.id)) &&
      (goalFilter === 'all' || t.goal_tag === goalFilter) &&
      (q === '' || t.title.toLowerCase().includes(q)),
  )
  const visibleIds = visibleTasks.map((t) => t.id)

  const shrinkTarget = (() => {
    for (const task of visibleTasks) {
      if (doneIds.has(task.id) || dismissedShrinks.has(task.id)) continue
      const suggestion = shrinkSuggestion(task.size, missesFor(task))
      if (suggestion) return { task, suggestion }
    }
    return null
  })()

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const el = e.target as HTMLElement | null
      if (
        el &&
        (el.tagName === 'INPUT' ||
          el.tagName === 'TEXTAREA' ||
          el.tagName === 'SELECT' ||
          el.isContentEditable)
      ) {
        return
      }
      if (showAdd || editing || focus) return
      if (e.key === '/') {
        e.preventDefault()
        searchRef.current?.focus()
        return
      }
      if (e.key.toLowerCase() === 'n') {
        e.preventDefault()
        setShowAdd(true)
        return
      }
      const n = Number(e.key)
      if (Number.isInteger(n) && n >= 1 && n <= 9) {
        const task = visibleTasks[n - 1]
        if (!task) return
        e.preventDefault()
        setDone(task, !doneIds.has(task.id), { x: 0.5, y: 0.5 })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  useEffect(() => {
    if (window.desktop && !loading) window.desktop.reportPending(pending, nextPending)
  }, [pending, nextPending, loading])

  return (
    <div className="space-y-4">
      <div className={shake ? 'screen-shake space-y-4' : 'space-y-4'}>
        <XpBar xp={profile.xp_total} />

        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <span className="pixel text-[8px] uppercase text-slate-400">
            {doneCount} / {tasks.length} done
          </span>
          <div className="flex flex-wrap items-center gap-3">
            {combo >= 2 && (
              <span className="pixel text-[8px] uppercase text-pink-300">Combo x{combo}</span>
            )}
            <span className="pixel flex items-center gap-1 text-[8px] uppercase text-[var(--arcade-cyan)]">
              <ShieldIcon className="h-3 w-3" />
              {shields}
            </span>
            <span className="pixel flex items-center gap-1 text-[8px] uppercase text-orange-300">
              <span key={profile.xp_total} className="flame-pulse">
                <FlameIcon className="h-3 w-3" />
              </span>
              {profile.current_streak} day streak
            </span>
          </div>
        </div>

        <div className="arcade-card p-3">
          <div className="flex items-center justify-between">
            <span className="pixel text-[8px] uppercase text-slate-400">Daily target</span>
            <span
              className={`pixel text-[8px] uppercase ${targetHit ? 'text-amber-300' : 'text-[var(--arcade-cyan)]'}`}
            >
              {doneCount}/{target}
              {targetHit ? ' · hit' : ''}
            </span>
          </div>
          <div className="mt-2 h-2 border border-[var(--arcade-border)] bg-[#0a1122]">
            <div
              className={`h-full ${targetHit ? 'bg-amber-400' : 'bg-[var(--arcade-cyan)]'}`}
              style={{ width: `${targetPct}%` }}
            />
          </div>
        </div>

        <DailyQuestCard
          quest={quest}
          isDone={questIsDone}
          busy={busy !== null}
          onComplete={completeQuestItem}
          onShare={shareQuest}
        />

        {challengeSeed && <ChallengeCard seed={challengeSeed} />}

        {dayCleared && (
          <div className="arcade-card border-2 border-emerald-500 p-3 shadow-[4px_4px_0_#000]">
            <p className="pixel text-[8px] uppercase text-emerald-300">Day cleared</p>
            <p className="mt-1 text-sm text-emerald-100/90">
              Every task is done.
              {profile.current_streak > 1
                ? ` ${profile.current_streak} days in a row — the machine is impressed.`
                : ' Enjoy the smug little glow.'}
            </p>
          </div>
        )}

        {atRisk && (
          <div className="border-2 border-orange-700 bg-orange-950/40 p-3">
            <p className="pixel text-[8px] uppercase text-orange-300">Streak at risk</p>
            <p className="mt-1 text-sm text-orange-200/90">
              {shields > 0
                ? 'You missed a day. Spend a shield to keep your streak alive.'
                : 'You missed a day and have no shields left.'}
            </p>
            {shields > 0 && (
              <button
                onClick={applyShield}
                disabled={busy !== null}
                className="arcade-btn mt-2 bg-orange-600 px-3 py-2 text-white"
              >
                Use shield ({shields})
              </button>
            )}
          </div>
        )}

        {shrinkTarget && (
          <div className="border-2 border-amber-700 bg-amber-950/30 p-3">
            <p className="pixel text-[8px] uppercase text-amber-300">Rough patch</p>
            <p className="mt-1 text-sm text-amber-100/90">
              <span className="text-amber-300">{shrinkTarget.task.title}</span> has slipped.
              Smaller is still a win — {shrinkTarget.suggestion.message}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                onClick={() => applyShrink(shrinkTarget.task, shrinkTarget.suggestion.size)}
                disabled={busy !== null}
                className="arcade-btn bg-amber-500 px-3 py-2 text-slate-950"
              >
                Downsize
              </button>
              <button
                onClick={() =>
                  setDismissedShrinks((prev) => new Set(prev).add(shrinkTarget.task.id))
                }
                className="arcade-btn bg-slate-700 px-3 py-2 text-white"
              >
                Keep it
              </button>
            </div>
          </div>
        )}

        {skippedCount > 0 && (
          <div className="arcade-card flex flex-wrap items-center justify-between gap-2 p-3">
            <p className="text-sm text-slate-400">
              {skippedCount} task{skippedCount === 1 ? '' : 's'} resting today — no XP, no reminders.
            </p>
            <button
              onClick={restoreSkipped}
              className="arcade-btn bg-slate-700 px-3 py-2 text-white"
            >
              Restore
            </button>
          </div>
        )}

        <button
          onClick={() => setShowAdd(true)}
          className="arcade-btn w-full border-dashed bg-[var(--arcade-panel-2)] px-3 py-3 text-[var(--arcade-cyan)]"
        >
          + Add task / goal
        </button>
        <p className="pixel text-center text-[8px] uppercase text-slate-400">
          Press 1–9 to toggle · N to add · / to search
        </p>

        {error && (
          <p className="border-2 border-rose-800 bg-rose-950 px-3 py-2 text-sm text-rose-300">{error}</p>
        )}
        {notice && (
          <p role="status" className="border-2 border-emerald-800 bg-emerald-950 px-3 py-2 text-sm text-emerald-300">
            {notice}
          </p>
        )}

        <div className="arcade-card space-y-2 p-3">
          <input
            ref={searchRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks…"
            aria-label="Search tasks"
            className="arcade-input w-full px-3 py-2"
          />
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by goal"
              value={goalFilter}
              onChange={(e) => setGoalFilter(e.target.value as GoalTag | 'all')}
              className="arcade-input px-2 py-1"
            >
              <option value="all">All goals</option>
              {GOALS.map((g) => (
                <option key={g.tag} value={g.tag}>
                  {g.label}
                </option>
              ))}
            </select>
            <label className="flex items-center gap-2 text-sm text-slate-300">
              <input
                type="checkbox"
                checked={hideDone}
                onChange={(e) => setHideDone(e.target.checked)}
              />
              Hide done
            </label>
            <span className="pixel ml-auto text-[8px] uppercase text-slate-400">
              {visibleTasks.length}/{activeTasks.length}
            </span>
          </div>
        </div>

        <div className="space-y-2">
          {!loading && tasks.length === 0 && (
            <p className="arcade-card p-4 text-sm text-slate-400">
              No tasks yet. Tap “+ Add task / goal” above.
            </p>
          )}
          {!loading && tasks.length > 0 && visibleTasks.length === 0 && (
            <p className="arcade-card p-4 text-sm text-slate-400">
              {skippedCount === tasks.length
                ? 'Everything is resting today. Restore the list if you changed your mind.'
                : 'No tasks match your filters.'}
            </p>
          )}
          {visibleTasks.map((task, i) => (
            <div
              key={task.id}
              className={i < 6 ? 'page-enter' : undefined}
              style={i < 6 ? { animationDelay: `${i * 30}ms` } : undefined}
            >
              <TaskRow
                task={task}
                done={doneIds.has(task.id)}
                busy={busy !== null}
                pinned={pins.has(task.id)}
                index={i < 9 ? i + 1 : undefined}
                onToggle={(e) => toggle(task, e)}
                onEdit={() => setEditing(task)}
              />
            </div>
          ))}
        </div>
      </div>

      {undoTask && (
        <div className="fixed inset-x-0 bottom-4 z-[65] flex justify-center px-4">
          <div
            role="status"
            className="arcade-card-hot flex items-center gap-3 border-2 border-emerald-400 px-4 py-3"
          >
            <span className="pixel text-[8px] text-emerald-300">+{undoTask.xp} XP · DONE</span>
            <button onClick={undo} className="arcade-btn bg-slate-700 px-3 py-2 text-white">
              Undo
            </button>
          </div>
        </div>
      )}

      {levelUp !== null && (
        <>
          {fxOn && <div className="screen-flash" aria-hidden="true" />}
          <div className="pointer-events-none fixed inset-0 z-[55] flex items-center justify-center">
            <div
              role="status"
              className="level-banner arcade-card-hot border-4 border-amber-300 px-8 py-6 text-center"
            >
              <p className="pixel glow-amber text-[18px] text-amber-300">LEVEL UP!</p>
              <p className="pixel mt-3 text-[10px] text-cyan-300">LEVEL {levelUp}</p>
            </div>
          </div>
        </>
      )}

      {showAdd && (
        <AddTaskSheet
          profile={profile}
          existing={tasks}
          onAdded={load}
          onProfileChange={onProfileChange}
          onClose={() => setShowAdd(false)}
        />
      )}

      {editing && (
        <EditTaskSheet
          task={editing}
          visibleIds={visibleIds}
          onClose={() => setEditing(null)}
          onSaved={load}
          onReordered={() => setTasks((t) => sortTasks(t))}
          onFocus={() => {
            setFocus(editing)
            setEditing(null)
          }}
          onSkip={() => skipForToday(editing)}
        />
      )}

      {focus && (
        <FocusMode
          task={focus}
          onClose={() => setFocus(null)}
          onComplete={() => setDone(focus, true)}
        />
      )}
    </div>
  )
}
