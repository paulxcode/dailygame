import { useEffect, useState } from 'react'
import { leagueBoard } from '../lib/api'
import type { LeagueRow } from '../lib/api'
import { COHORT_SIZE, LEAGUE_LABELS, movement, tierFromXp } from '../lib/league'
import { TrophyIcon } from './Icons'

export default function LeagueCard({ weekXp }: { weekXp: number }) {
  const [rows, setRows] = useState<LeagueRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    leagueBoard()
      .then((data) => {
        if (!cancelled) setRows(data)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const tier = tierFromXp(weekXp)
  const myIndex = rows.findIndex((r) => r.is_me)
  const rank = myIndex >= 0 ? myIndex + 1 : rows.length + 1
  const place = movement(rank, Math.max(rows.length, COHORT_SIZE), tier)
  const top = rows.slice(0, 5)

  return (
    <div className="arcade-card p-4">
      <div className="flex items-center justify-between">
        <p className="pixel flex items-center gap-2 text-[8px] uppercase text-slate-400">
          <TrophyIcon className="h-3 w-3" />
          {LEAGUE_LABELS[tier]} league
        </p>
        <span className="pixel text-[8px] uppercase text-amber-300">{weekXp} XP this week</span>
      </div>

      {loading ? (
        <p className="pixel blink mt-3 text-[8px] uppercase text-slate-400">Loading league…</p>
      ) : rows.length === 0 ? (
        <p className="mt-2 text-sm text-slate-400">
          Leaderboards appear once the server functions are installed. Your own week still counts:
          finish a task to start it.
        </p>
      ) : (
        <>
          <p className="mt-2 text-sm text-slate-300">
            You are <span className="text-[var(--arcade-cyan)]">#{rank}</span> of {rows.length} in
            your cohort.
            {place === 'promote' && ' Top five promote on Monday.'}
            {place === 'demote' && ' Bottom five drop on Monday.'}
            {place === 'stay' && ' Need a top-five finish to climb.'}
          </p>
          <ol className="mt-3 space-y-1">
            {top.map((row, i) => (
              <li
                key={`${row.display_name}-${i}`}
                className={`flex items-center justify-between border-2 px-2 py-1 text-sm ${
                  row.is_me
                    ? 'border-[var(--arcade-cyan)] bg-[var(--arcade-panel-2)] text-white'
                    : 'border-[var(--arcade-border)] text-slate-300'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className="pixel text-[8px] text-slate-400">{i + 1}</span>
                  {row.display_name}
                </span>
                <span className="pixel text-[8px] text-amber-300">{row.week_xp} XP</span>
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  )
}
