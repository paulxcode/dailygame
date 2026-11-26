import { todayISO } from '../lib/dates'

export default function YearHeatmap({ counts }: { counts: Record<string, number> }) {
  const end = new Date()
  const start = new Date()
  start.setDate(end.getDate() - 364)
  start.setDate(start.getDate() - start.getDay())

  const cells: { date: string; n: number }[] = []
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const date = todayISO(d)
    cells.push({ date, n: counts[date] ?? 0 })
  }

  const shade = (n: number) =>
    n === 0
      ? 'bg-[#0a1122] border-[#1e293b]'
      : n <= 2
        ? 'bg-emerald-900 border-emerald-800'
        : n <= 4
          ? 'bg-emerald-700 border-emerald-500'
          : 'bg-emerald-500 border-emerald-300 shadow-[0_0_6px_rgba(52,211,153,0.7)]'

  return (
    <div>
      <div className="overflow-x-auto pb-2">
        <div className="grid w-max grid-flow-col grid-rows-7 gap-1">
          {cells.map((c) => (
            <div
              key={c.date}
              role="img"
              aria-label={`${c.date}: ${c.n} tasks`}
              title={`${c.date}: ${c.n} tasks`}
              className={`h-3 w-3 border ${shade(c.n)}`}
            />
          ))}
        </div>
      </div>
      <div className="mt-2 flex items-center justify-end gap-1">
        <span className="pixel text-[8px] uppercase text-slate-400">Less</span>
        {[0, 1, 3, 5].map((n) => (
          <span key={n} className={`h-3 w-3 border ${shade(n)}`} />
        ))}
        <span className="pixel text-[8px] uppercase text-slate-400">More</span>
      </div>
    </div>
  )
}
