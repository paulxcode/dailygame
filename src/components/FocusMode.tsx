import { useEffect, useState } from 'react'
import type { Task } from '../lib/types'
import FocusTrap from './FocusTrap'

const DURATIONS = [5, 10, 25]

export default function FocusMode({
  task,
  onClose,
  onComplete,
}: {
  task: Task
  onClose: () => void
  onComplete: () => void
}) {
  const [total, setTotal] = useState(10 * 60)
  const [left, setLeft] = useState(10 * 60)
  const [running, setRunning] = useState(false)

  useEffect(() => {
    if (!running) return
    const t = window.setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000)
    return () => window.clearInterval(t)
  }, [running])

  useEffect(() => {
    if (left === 0) setRunning(false)
  }, [left])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  function choose(min: number) {
    setTotal(min * 60)
    setLeft(min * 60)
    setRunning(false)
  }

  const mm = String(Math.floor(left / 60)).padStart(2, '0')
  const ss = String(left % 60).padStart(2, '0')
  const pct = total ? Math.round(((total - left) / total) * 100) : 0

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Focus mode"
        className="arcade-card arcade-card-hot w-full max-w-md p-6 text-center"
      >
        <FocusTrap />
        <p className="pixel text-[8px] uppercase text-[var(--arcade-cyan)]">Focus mode</p>
        <p className="mt-3 text-lg text-white">{task.title}</p>
        <p className="pixel mt-2 text-[8px] text-amber-300">+{task.xp} XP + combo</p>
        <p
          className={`pixel mt-6 text-[36px] ${left === 0 ? 'glow-emerald text-emerald-300' : 'text-white'}`}
        >
          {mm}:{ss}
        </p>
        <div className="xp-track mt-4">
          <div className="xp-fill" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-4 flex justify-center gap-2">
          {DURATIONS.map((m) => (
            <button
              key={m}
              onClick={() => choose(m)}
              aria-pressed={total === m * 60}
              className={`pixel border-2 px-2 py-2 text-[8px] ${
                total === m * 60
                  ? 'border-black bg-[var(--arcade-cyan)] text-slate-950'
                  : 'border-[var(--arcade-border)] text-slate-300'
              }`}
            >
              {m}M
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => setRunning((r) => !r)}
            disabled={left === 0}
            className="arcade-btn bg-[var(--arcade-cyan)] px-4 py-3 text-slate-950"
          >
            {running ? 'Pause' : 'Start'}
          </button>
          <button
            onClick={() => {
              setLeft(total)
              setRunning(false)
            }}
            className="arcade-btn bg-slate-700 px-3 py-3 text-white"
          >
            Reset
          </button>
          <button
            onClick={() => {
              onComplete()
              onClose()
            }}
            className="arcade-btn bg-emerald-600 px-4 py-3 text-white"
          >
            Complete
          </button>
          <button onClick={onClose} className="arcade-btn bg-slate-800 px-3 py-3 text-white">
            Close
          </button>
        </div>
        <p className="pixel mt-4 text-[8px] uppercase text-slate-400">Esc to close</p>
      </div>
    </div>
  )
}
