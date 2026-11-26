import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { GOALS } from '../lib/types'
import type { GoalTag, LibraryTask, Profile, Task } from '../lib/types'
import { xpForSize } from '../lib/leveling'
import type { TaskSize } from '../lib/leveling'
import { playCoin } from '../lib/sfx'
import FocusTrap from './FocusTrap'

export default function AddTaskSheet({
  profile,
  existing,
  onAdded,
  onProfileChange,
  onClose,
}: {
  profile: Profile
  existing: Task[]
  onAdded: () => Promise<void> | void
  onProfileChange: (p: Profile) => void
  onClose: () => void
}) {
  const [tab, setTab] = useState<'library' | 'custom'>('library')
  const [category, setCategory] = useState<GoalTag>(profile.goals[0] ?? 'general')
  const [library, setLibrary] = useState<LibraryTask[]>([])
  const [loadingLibrary, setLoadingLibrary] = useState(true)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [size, setSize] = useState<TaskSize>('small')
  const [customGoal, setCustomGoal] = useState<GoalTag | ''>(profile.goals[0] ?? '')
  const [busyKey, setBusyKey] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const { data, error: queryError } = await supabase.from('task_library').select('*')
        if (cancelled) return
        if (queryError) setError(queryError.message)
        else setLibrary((data ?? []) as LibraryTask[])
      } catch {
        if (!cancelled) setError('Could not load tasks')
      } finally {
        if (!cancelled) setLoadingLibrary(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  const addedKeys = new Set(
    existing.filter((t) => t.goal_tag).map((t) => `${t.goal_tag}|${t.title}`),
  )

  async function ensureGoal(tag: GoalTag | null) {
    if (!tag || profile.goals.includes(tag)) return
    const { data, error: updateError } = await supabase
      .from('profiles')
      .update({ goals: [...profile.goals, tag] })
      .eq('id', profile.id)
      .select('*')
      .single()
    if (updateError) throw updateError
    if (data) onProfileChange(data as Profile)
  }

  async function addLibrary(t: LibraryTask) {
    const key = `${t.goal_tag}|${t.title}`
    if (busyKey || addedKeys.has(key)) return
    setBusyKey(key)
    setError(null)
    try {
      await ensureGoal(t.goal_tag)
      const { error: insertError } = await supabase.from('tasks').insert({
        user_id: profile.id,
        title: t.title,
        size: t.size,
        xp: t.xp,
        kind: 'recurring',
        goal_tag: t.goal_tag,
        description: t.description ?? null,
      })
      if (insertError) throw insertError
      await onAdded()
      playCoin()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setBusyKey(null)
    }
  }

  async function addCustom() {
    if (!title.trim()) {
      setError('Give the task a title.')
      return
    }
    setBusyKey('custom')
    setError(null)
    try {
      await ensureGoal(customGoal || null)
      const { error: insertError } = await supabase.from('tasks').insert({
        user_id: profile.id,
        title: title.trim(),
        size,
        xp: xpForSize(size),
        kind: 'recurring',
        goal_tag: customGoal || null,
        description: description.trim() || null,
      })
      if (insertError) throw insertError
      setTitle('')
      setDescription('')
      await onAdded()
      playCoin()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setBusyKey(null)
    }
  }

  const items = library.filter((t) => t.goal_tag === category)

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/70 sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-task-title"
        className="arcade-card arcade-card-hot max-h-[88vh] w-full max-w-lg overflow-y-auto p-4"
      >
        <FocusTrap />
        <div className="mb-3 flex items-center justify-between gap-2 border-b-2 border-[var(--arcade-border)] pb-3">
          <h2 id="add-task-title" className="pixel text-[11px] uppercase text-cyan-300">
            Add task / goal
          </h2>
          <button
            ref={closeRef}
            onClick={onClose}
            aria-label="Close"
            className="arcade-btn bg-slate-700 px-2 py-2 text-white"
          >
            X
          </button>
        </div>

        <div className="mb-3 flex gap-1">
          <button
            onClick={() => setTab('library')}
            aria-pressed={tab === 'library'}
            className={`pixel border-2 px-3 py-2 text-[8px] uppercase ${
              tab === 'library'
                ? 'border-black bg-indigo-600 text-white shadow-[2px_2px_0_#000]'
                : 'border-transparent text-slate-400 hover:text-cyan-300'
            }`}
          >
            Library
          </button>
          <button
            onClick={() => setTab('custom')}
            aria-pressed={tab === 'custom'}
            className={`pixel border-2 px-3 py-2 text-[8px] uppercase ${
              tab === 'custom'
                ? 'border-black bg-indigo-600 text-white shadow-[2px_2px_0_#000]'
                : 'border-transparent text-slate-400 hover:text-cyan-300'
            }`}
          >
            My own
          </button>
        </div>

        {error && (
          <p className="mb-3 border-2 border-rose-800 bg-rose-950 px-3 py-2 text-sm text-rose-300">
            {error}
          </p>
        )}

        {tab === 'library' ? (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1">
              {GOALS.map((g) => (
                <button
                  key={g.tag}
                  onClick={() => setCategory(g.tag)}
                  aria-pressed={category === g.tag}
                  className={`border-2 px-2 py-1 text-sm ${
                    category === g.tag
                      ? 'border-black bg-cyan-500 text-slate-950 shadow-[2px_2px_0_#000]'
                      : 'border-[var(--arcade-border)] bg-[var(--arcade-panel-2)] text-slate-300 hover:border-[var(--arcade-border-hot)]'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            {loadingLibrary ? (
              <p className="pixel blink text-[8px] text-cyan-300">LOADING…</p>
            ) : items.length === 0 ? (
              <p className="text-sm text-slate-400">No tasks in this category yet.</p>
            ) : (
              <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {items.map((t) => {
                  const key = `${t.goal_tag}|${t.title}`
                  const added = addedKeys.has(key)
                  return (
                    <li
                      key={t.id}
                      className="flex items-center justify-between gap-2 border-2 border-[var(--arcade-border)] bg-[var(--arcade-panel-2)] px-3 py-2"
                    >
                      <span className="min-w-0 flex-1 text-sm text-slate-200">
                        <span className="block">{t.title}</span>
                        {t.description && (
                          <span className="mt-0.5 block text-xs leading-tight text-slate-400">
                            {t.description}
                          </span>
                        )}
                      </span>
                      <span className="pixel text-[8px] text-amber-300">+{t.xp}</span>
                      <button
                        onClick={() => addLibrary(t)}
                        disabled={added || busyKey === key}
                        className="arcade-btn bg-emerald-600 px-2 py-2 text-white"
                      >
                        {added ? 'Added' : busyKey === key ? '…' : 'Add'}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <input
              autoFocus
              aria-label="Task title"
              placeholder="Type your own task"
              value={title}
              maxLength={200}
              onChange={(e) => setTitle(e.target.value)}
              className="arcade-input w-full px-3 py-2"
            />
            <input
              aria-label="Why this task matters (optional)"
              placeholder="One line to fire yourself up (optional)"
              value={description}
              maxLength={160}
              onChange={(e) => setDescription(e.target.value)}
              className="arcade-input w-full px-3 py-2"
            />
            <div className="flex flex-wrap gap-2">
              <select
                aria-label="Task size"
                value={size}
                onChange={(e) => setSize(e.target.value as TaskSize)}
                className="arcade-input px-2 py-1"
              >
                <option value="small">Small (+5)</option>
                <option value="medium">Medium (+10)</option>
                <option value="big">Big (+20)</option>
              </select>
              <select
                aria-label="Goal"
                value={customGoal}
                onChange={(e) => setCustomGoal(e.target.value as GoalTag | '')}
                className="arcade-input px-2 py-1"
              >
                <option value="">No goal</option>
                {GOALS.map((g) => (
                  <option key={g.tag} value={g.tag}>
                    {g.label}
                  </option>
                ))}
              </select>
              <button
                onClick={addCustom}
                disabled={busyKey === 'custom'}
                className="arcade-btn bg-emerald-600 px-3 py-2 text-white"
              >
                {busyKey === 'custom' ? 'Adding…' : 'Add'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
