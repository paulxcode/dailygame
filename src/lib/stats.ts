import { supabase } from './supabase'

export type CompletionRow = { completed_on: string; xp_awarded: number }

export type CareerStats = {
  completions: number
  activeDays: number
  bestDayXp: number
  avgXpPerDay: number
}

export function careerStats(rows: CompletionRow[], totalXp: number): CareerStats {
  const byDay = new Map<string, number>()
  for (const row of rows) {
    byDay.set(row.completed_on, (byDay.get(row.completed_on) ?? 0) + (row.xp_awarded ?? 0))
  }
  let bestDayXp = 0
  for (const xp of byDay.values()) if (xp > bestDayXp) bestDayXp = xp
  const activeDays = byDay.size
  return {
    completions: rows.length,
    activeDays,
    bestDayXp,
    avgXpPerDay: activeDays ? Math.round(totalXp / activeDays) : 0,
  }
}

const PAGE = 1000

export async function fetchAllCompletions(userId: string): Promise<CompletionRow[]> {
  const rows: CompletionRow[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('completions')
      .select('completed_on, xp_awarded')
      .eq('user_id', userId)
      .order('id', { ascending: true })
      .range(from, from + PAGE - 1)
    if (error) throw error
    rows.push(...((data ?? []) as CompletionRow[]))
    if (!data || data.length < PAGE) break
  }
  return rows
}
