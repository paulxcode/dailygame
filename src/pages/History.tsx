import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Profile } from '../lib/types'
import { todayISO } from '../lib/dates'
import { levelForXp } from '../lib/leveling'
import YearHeatmap from '../components/YearHeatmap'

export default function History({ profile }: { profile: Profile }) {
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [totalXp, setTotalXp] = useState(0)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const start = new Date()
    start.setDate(start.getDate() - 370)
    const startISO = todayISO(start)

    Promise.resolve(
      supabase
        .from('completions')
        .select('completed_on, xp_awarded')
        .eq('user_id', profile.id)
        .gte('completed_on', startISO)
    )
      .then(({ data, error: queryError }) => {
        if (queryError) {
          setError(queryError.message)
          return
        }
        const nextCounts: Record<string, number> = {}
        let xp = 0
        for (const row of data ?? []) {
          const day = row.completed_on as string
          nextCounts[day] = (nextCounts[day] ?? 0) + 1
          xp += Number(row.xp_awarded) || 0
        }
        setCounts(nextCounts)
        setTotalXp(xp)
      })
      .catch(() => setError('Could not load history'))
  }, [profile.id])

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat i={0} label="Total XP" value={profile.xp_total} accent="text-amber-300" />
        <Stat i={1} label="Level" value={levelForXp(profile.xp_total)} accent="text-cyan-300" />
        <Stat i={2} label="Streak" value={profile.current_streak} accent="text-orange-300" />
        <Stat i={3} label="Longest" value={profile.longest_streak} accent="text-emerald-300" />
      </div>

      <div className="arcade-card p-4">
        <p className="pixel mb-3 text-[8px] uppercase text-slate-400">Last 365 days</p>
        <YearHeatmap counts={counts} />
        <p className="pixel mt-3 text-[8px] uppercase text-slate-400">
          {totalXp} XP earned in the last 365 days
        </p>
      </div>

      {error && (
        <p className="border-2 border-rose-800 bg-rose-950 px-3 py-2 text-sm text-rose-300">{error}</p>
      )}
    </div>
  )
}

function Stat({ i, label, value, accent }: { i: number; label: string; value: number; accent: string }) {
  return (
    <div
      className="arcade-card page-enter p-3"
      style={{ animationDelay: `${i * 60}ms` }}
    >
      <p className="pixel text-[8px] uppercase text-slate-400">{label}</p>
      <p className={`pixel mt-2 text-[16px] ${accent}`}>{value}</p>
    </div>
  )
}
