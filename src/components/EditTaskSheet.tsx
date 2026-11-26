import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { GOALS } from '../lib/types'
import type { GoalTag, Task } from '../lib/types'
import { xpForSize } from '../lib/leveling'
import type { TaskSize } from '../lib/leveling'
import { moveTask, pinnedIds, togglePin } from '../lib/taskOrder'
import FocusTrap from './FocusTrap'

export default function EditTaskSheet({
  task,
  visibleIds,
  onClose,
  onSaved,
  onReordered,
  onFocus,
  onSkip,
}: {
  task: Task
  visibleIds: string[]
  onClose: () => void
  onSaved: () => Promise<void> | void
  onReordered: () => void
  onFocus: () => void
  onSkip: () => void
}) {
  const [title, setTitle] = useState(task.title)
  const [description, setDescription] = useState(task.description ?? '')
  const [size, setSize] = useState<TaskSize>(task.size)
  const [goal, setGoal] = useState<GoalTag | ''>(task.goal_tag ?? '')
  const [dueDate, setDueDate] = useState(task.due_date ?? '')
  const [pinned, setPinned] = useState(() => pinnedIds().has(task.id))
  const [busy, setBusy] = useState(false)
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

  const index = visibleIds.indexOf(task.id)

  async function save() {
    if (!title.trim()) {
      setError('Give the task a title.')
      return
    }
    if (task.kind === 'oneoff' && !dueDate) {
      setError('One-off tasks need a due date.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const { error: updateError } = await supabase
        .from('tasks')
        .update({
          title: title.trim(),
          description: description.trim() || null,
          size,
          xp: xpForSize(size),
          goal_tag: goal || null,
          due_date: task.kind === 'oneoff' ? dueDate : null,
        })
        .eq('id', task.id)
      if (updateError) throw updateError
      await onSaved()
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (!window.confirm('Remove this task? Past completions stay in your history.')) return
    setBusy(true)
    setError(null)
    try {
      const { error: updateError } = await supabase
        .from('tasks')
        .update({ active: false })
        .eq('id', task.id)
      if (updateError) throw updateError
      await onSaved()
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  function toggle() {
    const on = togglePin(task.id)
    setPinned(on)
    onReordered()
  }

  function move(dir: -1 | 1) {
    moveTask(task.id, dir, visibleIds)
    onReordered()
  }

  return (
    <div
      className="fixed inset-0 z-[72] flex items-end justify-center bg-black/70 sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-task-title"
        className="arcade-card arcade-card-hot max-h-[88vh] w-full max-w-lg overflow-y-auto p-4"
      >
        <FocusTrap />
        <div className="mb-3 flex items-center justify-between gap-2 border-b-2 border-[var(--arcade-border)] pb-3">
          <h2 id="edit-task-title" className="pixel text-[11px] uppercase text-[var(--arcade-cyan)]">
            Edit task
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

        {error && (
          <p className="mb-3 border-2 border-rose-800 bg-rose-950 px-3 py-2 text-sm text-rose-300">
            {error}
          </p>
        )}

        <div className="space-y-3">
          <input
            aria-label="Task title"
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
              value={goal}
              onChange={(e) => setGoal(e.target.value as GoalTag | '')}
              className="arcade-input px-2 py-1"
            >
              <option value="">No goal</option>
              {GOALS.map((g) => (
                <option key={g.tag} value={g.tag}>
                  {g.label}
                </option>
              ))}
            </select>
            {task.kind === 'oneoff' && (
              <input
                type="date"
                aria-label="Due date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="arcade-input px-2 py-1"
              />
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={save}
              disabled={busy}
              className="arcade-btn bg-emerald-600 px-4 py-3 text-white"
            >
              Save
            </button>
            <button
              onClick={onFocus}
              disabled={busy}
              className="arcade-btn bg-[var(--arcade-cyan)] px-3 py-3 text-slate-950"
            >
              Focus
            </button>
            <button
              onClick={toggle}
              aria-pressed={pinned}
              className="arcade-btn bg-indigo-600 px-3 py-3 text-white"
            >
              {pinned ? 'Unpin' : 'Pin'}
            </button>
            <button
              onClick={onSkip}
              disabled={busy}
              className="arcade-btn bg-slate-700 px-3 py-3 text-white"
            >
              Skip today
            </button>
            <button
              onClick={() => move(-1)}
              disabled={index <= 0}
              className="arcade-btn bg-slate-700 px-3 py-3 text-white"
            >
              Up
            </button>
            <button
              onClick={() => move(1)}
              disabled={index < 0 || index >= visibleIds.length - 1}
              className="arcade-btn bg-slate-700 px-3 py-3 text-white"
            >
              Down
            </button>
          </div>

          <button
            onClick={remove}
            disabled={busy}
            className="arcade-btn w-full bg-rose-600 px-4 py-3 text-white"
          >
            Remove task
          </button>
          <p className="text-xs text-slate-400">
            Removing hides the task from Today but keeps its past completions and XP. Skip today
            rests it until tomorrow with no XP, no streak credit and no reminders.
          </p>
        </div>
      </div>
    </div>
  )
}
