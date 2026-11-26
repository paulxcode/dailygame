import type { QuestItem } from '../lib/dailyQuest'
import { goalLabel } from '../lib/types'
import { BoltIcon } from './Icons'

export default function DailyQuestCard({
  quest,
  isDone,
  busy,
  onComplete,
  onShare,
}: {
  quest: QuestItem[]
  isDone: (item: QuestItem) => boolean
  busy: boolean
  onComplete: (item: QuestItem) => void
  onShare: () => void
}) {
  if (quest.length === 0) return null
  const done = quest.filter(isDone).length
  const pct = Math.round((done / quest.length) * 100)

  return (
    <div className="arcade-card arcade-card-hot p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="pixel flex items-center gap-2 text-[9px] uppercase text-[var(--arcade-cyan)]">
          <BoltIcon className="h-3 w-3" />
          Today&apos;s quest
        </p>
        <span className="pixel text-[8px] uppercase text-slate-400">
          {done}/{quest.length} cleared
        </span>
      </div>
      <div className="mt-2 h-2 border border-[var(--arcade-border)] bg-[#0a1122]">
        <div
          className={`h-full ${done === quest.length ? 'bg-amber-400' : 'bg-[var(--arcade-cyan)]'}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <ul className="mt-3 space-y-2">
        {quest.map((item) => {
          const complete = isDone(item)
          const label = goalLabel(item.goal_tag)
          return (
            <li
              key={item.id}
              className={`flex items-center justify-between gap-2 border-2 px-2 py-2 text-sm ${
                complete
                  ? 'border-emerald-700 bg-emerald-950/40 text-slate-400'
                  : 'border-[var(--arcade-border)] bg-[var(--arcade-panel-2)] text-slate-200'
              }`}
            >
              <span className="min-w-0 flex-1">
                <span className={complete ? 'line-through' : ''}>{item.title}</span>
                <span className="ml-2 text-xs text-slate-500">
                  {label} · {item.size} · +{item.xp}
                </span>
                {item.description && (
                  <span className="mt-1 block text-xs leading-tight text-slate-400">
                    {item.description}
                  </span>
                )}
              </span>
              {complete ? (
                <span className="pixel text-[8px] uppercase text-emerald-300">Done</span>
              ) : (
                <button
                  onClick={() => onComplete(item)}
                  disabled={busy}
                  className="arcade-btn shrink-0 bg-[var(--arcade-cyan)] px-2 py-2 text-[8px] text-slate-950"
                >
                  Clear
                </button>
              )}
            </li>
          )
        })}
      </ul>

      <button
        onClick={onShare}
        className="arcade-btn mt-3 w-full bg-slate-700 px-3 py-2 text-white"
      >
        Share today&apos;s quest
      </button>
      <p className="mt-2 text-xs text-slate-500">
        Everyone playing on the same date gets a comparable set — the link carries your seed.
      </p>
    </div>
  )
}
