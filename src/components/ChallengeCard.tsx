import { useEffect, useState } from 'react'
import { challengeBoard, joinChallenge } from '../lib/api'
import type { ChallengeRow } from '../lib/api'

export default function ChallengeCard({ seed }: { seed: string }) {
  const [rows, setRows] = useState<ChallengeRow[]>([])
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    joinChallenge(seed)
      .then(() => challengeBoard(seed))
      .then((board) => {
        if (!cancelled) setRows(board)
      })
      .catch(() => {
        if (!cancelled) setError('Challenges need the v4 SQL — run supabase/schema.sql.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [seed])

  const link = `${window.location.origin}${window.location.pathname}?quest=${encodeURIComponent(seed)}`

  return (
    <section className="arcade-card space-y-3 border-amber-500/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="pixel text-[10px] uppercase text-amber-300">Challenge</h2>
        <span className="pixel text-[8px] uppercase text-slate-500">
          {rows.length} player{rows.length === 1 ? '' : 's'}
        </span>
      </div>

      {error && <p className="pixel text-[8px] leading-relaxed text-rose-400">{error}</p>}

      {!error && loading && (
        <p className="pixel blink text-[8px] uppercase text-cyan-300">Loading standings…</p>
      )}

      {!error && !loading && (
        <ol className="space-y-1">
          {rows.map((row) => (
            <li
              key={`${row.display_name}-${row.is_me ? 'me' : 'them'}`}
              className={`flex items-center justify-between gap-2 border-2 px-2 py-1 text-sm ${
                row.is_me
                  ? 'border-[var(--arcade-cyan)] bg-[var(--arcade-panel-2)] text-white'
                  : 'border-[var(--arcade-border)] text-slate-300'
              }`}
            >
              <span className="min-w-0 truncate">
                {row.display_name}
                {row.is_me && <span className="pixel ml-1 text-[8px] text-cyan-300">YOU</span>}
              </span>
              <span className="pixel shrink-0 text-[8px] uppercase text-amber-300">
                {row.day_xp} xp · {row.done} done
              </span>
            </li>
          ))}
        </ol>
      )}

      <button
        onClick={() => {
          navigator.clipboard?.writeText(link).then(
            () => {
              setCopied(true)
              window.setTimeout(() => setCopied(false), 2000)
            },
            () => setError('Could not copy — select the link from the address bar instead.'),
          )
        }}
        className="arcade-btn bg-amber-600 px-3 py-2 text-slate-950"
      >
        {copied ? 'Copied!' : 'Copy invite link'}
      </button>
    </section>
  )
}
