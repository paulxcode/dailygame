import type { Task } from '../lib/types'
import { goalLabel } from '../lib/types'
import { todayISO } from '../lib/dates'
import { PinIcon } from './Icons'

export default function TaskRow({
  task,
  done,
  busy,
  pinned,
  onToggle,
  onEdit,
  index,
}: {
  task: Task
  done: boolean
  busy: boolean
  pinned: boolean
  onToggle: (e: React.MouseEvent<HTMLButtonElement>) => void
  onEdit: () => void
  index?: number
}) {
  const today = todayISO()
  const overdue = !done && task.kind === 'oneoff' && !!task.due_date && task.due_date < today
  const dueToday = !done && task.kind === 'oneoff' && task.due_date === today

  return (
    <div
      className={`relative flex w-full items-center gap-2 border-2 border-[var(--arcade-border)] bg-[var(--arcade-panel)] p-2 shadow-[4px_4px_0_#000] transition-transform hover:-translate-y-0.5 hover:border-[var(--arcade-border-hot)] ${done ? 'row-flash' : ''}`}
    >
      <button
        onClick={onToggle}
        disabled={busy}
        aria-pressed={done}
        className="flex flex-1 items-center gap-3 p-1 text-left disabled:opacity-60"
      >
        <span
          aria-hidden="true"
          className="pixel w-3 shrink-0 text-center text-[8px] text-slate-500"
        >
          {index ?? ''}
        </span>
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center border-2 text-lg font-bold ${
            done
              ? 'check-pop border-emerald-300 bg-emerald-500 text-slate-950 shadow-[0_0_10px_rgba(52,211,153,0.8)]'
              : 'border-[var(--arcade-border-hot)] bg-slate-800 text-transparent'
          }`}
        >
          {done ? '✓' : ''}
        </span>
        {pinned && <PinIcon className="h-3 w-3 shrink-0 text-[var(--arcade-cyan)]" title="Pinned" />}
        <span className="min-w-0 flex-1">
          <span className={`block ${done ? 'text-slate-400 line-through' : ''}`}>{task.title}</span>
          {task.description && (
            <span
              className={`mt-0.5 block text-xs leading-tight ${
                done ? 'text-slate-500' : 'text-slate-400'
              }`}
            >
              {task.description}
            </span>
          )}
        </span>
        {overdue && (
          <span className="arcade-chip border-rose-700 bg-rose-950 text-rose-300">OVERDUE</span>
        )}
        {dueToday && (
          <span className="arcade-chip border-amber-700 bg-amber-950 text-amber-300">TODAY</span>
        )}
        {task.goal_tag && (
          <span className="arcade-chip bg-[var(--arcade-panel-2)] text-slate-300">
            {goalLabel(task.goal_tag)}
          </span>
        )}
        <span className="pixel text-[10px] text-amber-300">+{task.xp}</span>
      </button>
      <button
        onClick={onEdit}
        disabled={busy}
        aria-label={`Edit ${task.title}`}
        className="pixel shrink-0 border-2 border-[var(--arcade-border)] bg-[var(--arcade-panel-2)] px-2 py-2 text-[9px] text-slate-300 hover:border-[var(--arcade-border-hot)] hover:text-[var(--arcade-cyan)] disabled:opacity-50"
      >
        ⋯
      </button>
      {done && (
        <span className="xp-float pixel right-4 top-1 text-[10px] text-emerald-300 glow-emerald">
          +{task.xp} XP
        </span>
      )}
    </div>
  )
}
