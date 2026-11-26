import { levelProgress, rankForLevel } from '../lib/leveling'

export default function XpBar({ xp }: { xp: number }) {
  const p = levelProgress(xp)
  const toNext = p.span - p.into
  return (
    <div className="arcade-card arcade-card-hot p-4">
      <div className="mb-3 flex items-end justify-between">
        <div className="flex items-center gap-3">
          <span className="pixel glow-amber text-[20px] text-amber-300">{p.level}</span>
          <div>
            <p className="pixel text-[8px] uppercase text-amber-300">{rankForLevel(p.level)}</p>
            <p className="pixel text-[8px] text-slate-400">
              {p.into} / {p.span} XP
            </p>
          </div>
        </div>
        <span className="pixel text-[8px] uppercase text-cyan-300">XP</span>
      </div>
      <div className="xp-track">
        <div className="xp-fill" style={{ width: `${p.pct}%` }} />
      </div>
      <p className="pixel mt-2 text-[8px] uppercase text-slate-400">
        {toNext} XP to Lv {p.level + 1}
      </p>
    </div>
  )
}
