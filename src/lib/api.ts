import { supabase } from './supabase'
import type { Profile, Task } from './types'
import { comboBonus } from './combo'
import { todayISO } from './dates'
import { nextStreak } from './streak'
import { enqueue, isOfflineError, pendingOps, removeOp } from './syncQueue'

type RpcError = { code?: string; message?: string } | null

function missingServerFunction(error: RpcError): boolean {
  if (!error) return false
  const code = error.code ?? ''
  return (
    code === 'PGRST202' ||
    code === '42883' ||
    /could not find the function|does not exist/i.test(error.message ?? '')
  )
}

export function deviceTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  } catch {
    return 'UTC'
  }
}

export type CompleteResult = { profile: Profile; xpAwarded: number; queued: boolean }
export type UndoResult = { profile: Profile; queued: boolean }

function optimisticComplete(profile: Profile, xp: number): Profile {
  const today = todayISO()
  const streak = nextStreak(
    profile.last_completed_date,
    today,
    profile.current_streak,
    profile.longest_streak,
  )
  return {
    ...profile,
    xp_total: profile.xp_total + xp,
    current_streak: streak.current,
    longest_streak: streak.longest,
    last_completed_date: today,
  }
}

function optimisticUncomplete(profile: Profile, xp: number): Profile {
  return { ...profile, xp_total: Math.max(0, profile.xp_total - xp) }
}

export async function completeTask(
  task: Task,
  combo: number,
  profile: Profile,
): Promise<CompleteResult> {
  const bonus = comboBonus(combo)
  const xpAwarded = task.xp + bonus
  try {
    const { data, error } = await supabase.rpc('complete_task', {
      p_task_id: task.id,
      p_bonus: bonus,
    })
    if (!error && data) return { profile: data as Profile, xpAwarded, queued: false }
    if (!missingServerFunction(error)) throw error
    return { ...(await legacyComplete(task, bonus)), queued: false }
  } catch (e) {
    if (!isOfflineError(e)) throw e
    enqueue({ kind: 'complete', taskId: task.id, profileId: profile.id, bonus })
    return { profile: optimisticComplete(profile, xpAwarded), xpAwarded, queued: true }
  }
}

export async function uncompleteTask(
  task: Task,
  profile: Profile,
  xp: number,
): Promise<UndoResult> {
  try {
    const { data, error } = await supabase.rpc('uncomplete_task', { p_task_id: task.id })
    if (!error && data) return { profile: data as Profile, queued: false }
    if (!missingServerFunction(error)) throw error
    return { profile: await legacyUncomplete(task), queued: false }
  } catch (e) {
    if (!isOfflineError(e)) throw e
    enqueue({ kind: 'uncomplete', taskId: task.id, profileId: profile.id })
    return { profile: optimisticUncomplete(profile, xp), queued: true }
  }
}

export async function flushQueue(): Promise<number> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 0
  const ops = pendingOps()
  let applied = 0
  for (const op of ops) {
    try {
      if (op.kind === 'complete') {
        const { error } = await supabase.rpc('complete_task', {
          p_task_id: op.taskId,
          p_bonus: op.bonus,
        })
        if (error && !missingServerFunction(error)) throw error
        if (error && missingServerFunction(error)) {
          const { data: task } = await supabase.from('tasks').select('*').eq('id', op.taskId).maybeSingle()
          if (task) await legacyComplete(task as Task, op.bonus)
        }
      } else {
        const { error } = await supabase.rpc('uncomplete_task', { p_task_id: op.taskId })
        if (error && !missingServerFunction(error)) throw error
        if (error && missingServerFunction(error)) {
          const { data: task } = await supabase.from('tasks').select('*').eq('id', op.taskId).maybeSingle()
          if (task) await legacyUncomplete(task as Task)
        }
      }
      removeOp(op.id)
      applied++
    } catch {
    }
  }
  return applied
}

export async function deleteAccount(): Promise<void> {
  const { error } = await supabase.rpc('delete_account')
  if (!error) return
  if (!missingServerFunction(error)) throw error

  const { data } = await supabase.auth.getUser()
  const id = data.user?.id
  if (!id) return
  await supabase.from('completions').delete().eq('user_id', id)
  await supabase.from('tasks').delete().eq('user_id', id)
  await supabase.from('profiles').delete().eq('id', id)
}

async function legacyComplete(task: Task, bonus: number): Promise<{ profile: Profile; xpAwarded: number }> {
  const today = todayISO()
  const xp = task.xp + bonus
  const { error: insertError } = await supabase.from('completions').insert({
    user_id: task.user_id,
    task_id: task.id,
    completed_on: today,
    xp_awarded: xp,
  })
  if (insertError) throw insertError

  const { data: current, error: readError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', task.user_id)
    .single()
  if (readError) throw readError
  const before = current as Profile
  const streak = nextStreak(before.last_completed_date, today, before.current_streak, before.longest_streak)

  const { data: updated, error: updateError } = await supabase
    .from('profiles')
    .update({
      xp_total: before.xp_total + xp,
      current_streak: streak.current,
      longest_streak: streak.longest,
      last_completed_date: today,
    })
    .eq('id', task.user_id)
    .select('*')
    .single()
  if (updateError) throw updateError

  if (task.kind === 'oneoff') {
    const { error: markError } = await supabase
      .from('tasks')
      .update({ completed_at: new Date().toISOString() })
      .eq('id', task.id)
    if (markError) throw markError
  }
  return { profile: updated as Profile, xpAwarded: xp }
}

export function streakFromDates(dates: string[], today: string): { current: number; longest: number } {
  const unique = [...new Set(dates)].sort()
  let run = 0
  let longest = 0
  let previous: string | null = null
  for (const day of unique) {
    run = previous && day === dayAfter(previous) ? run + 1 : 1
    longest = Math.max(longest, run)
    previous = day
  }
  const last = unique[unique.length - 1]
  const alive = last && (last === today || last === dayBefore(today))
  return { current: alive ? run : 0, longest }
}

function dayAfter(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}

function dayBefore(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() - 1)
  return d.toISOString().slice(0, 10)
}

async function legacyUncomplete(task: Task): Promise<Profile> {
  const today = todayISO()
  const { data: row } = await supabase
    .from('completions')
    .select('xp_awarded')
    .eq('user_id', task.user_id)
    .eq('task_id', task.id)
    .eq('completed_on', today)
    .maybeSingle()
  const awarded = Number(row?.xp_awarded) || task.xp

  const { error: deleteError } = await supabase
    .from('completions')
    .delete()
    .eq('user_id', task.user_id)
    .eq('task_id', task.id)
    .eq('completed_on', today)
  if (deleteError) throw deleteError

  const { data: current, error: readError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', task.user_id)
    .single()
  if (readError) throw readError
  const before = current as Profile

  const { data: history } = await supabase
    .from('completions')
    .select('completed_on')
    .eq('user_id', task.user_id)
  const dates = ((history ?? []) as { completed_on: string }[]).map((r) => r.completed_on)
  const streak = streakFromDates(dates, today)
  const lastCompleted = dates.length > 0 ? [...dates].sort().slice(-1)[0] : null

  const { data: updated, error: updateError } = await supabase
    .from('profiles')
    .update({
      xp_total: Math.max(0, before.xp_total - awarded),
      current_streak: streak.current,
      longest_streak: Math.max(streak.longest, 0),
      last_completed_date: lastCompleted,
    })
    .eq('id', task.user_id)
    .select('*')
    .single()
  if (updateError) throw updateError

  if (task.kind === 'oneoff') {
    const { error: resetError } = await supabase
      .from('tasks')
      .update({ completed_at: null })
      .eq('id', task.id)
    if (resetError) throw resetError
  }
  return updated as Profile
}

export async function syncTimezone(profile: Profile): Promise<Profile | null> {
  const timezone = deviceTimezone()
  if (profile.timezone === timezone) return profile
  const { data, error } = await supabase
    .from('profiles')
    .update({ timezone })
    .eq('id', profile.id)
    .select('*')
    .single()
  if (error) return null
  return data as Profile
}

export async function claimWeeklyShield(): Promise<Profile | null> {
  const { data, error } = await supabase.rpc('grant_weekly_shield')
  if (error || !data) return null
  return data as Profile
}

export async function useShield(): Promise<Profile> {
  const { data, error } = await supabase.rpc('use_shield')
  if (error) throw error
  return data as Profile
}

export type AchievementUnlocks = Record<string, string>

export async function fetchAchievementUnlocks(): Promise<AchievementUnlocks> {
  const { data, error } = await supabase.from('achievements').select('achievement_id, unlocked_at')
  if (error || !data) return {}
  const map: AchievementUnlocks = {}
  for (const row of data as { achievement_id: string; unlocked_at: string }[]) {
    map[row.achievement_id] = row.unlocked_at
  }
  return map
}

export async function claimAchievements(ids: string[]): Promise<AchievementUnlocks> {
  if (ids.length === 0) return {}
  const { data, error } = await supabase.rpc('claim_achievements', { p_ids: ids })
  if (error || !data) return {}
  const map: AchievementUnlocks = {}
  for (const row of data as { achievement_id: string; unlocked_at: string }[]) {
    map[row.achievement_id] = row.unlocked_at
  }
  return map
}

export type LeagueRow = { cohort: number; display_name: string; week_xp: number; is_me: boolean }

export async function leagueBoard(): Promise<LeagueRow[]> {
  const { data, error } = await supabase.rpc('league_board')
  if (error || !data) return []
  return data as LeagueRow[]
}

export type LibraryInput = {
  title: string
  goal_tag: string
  size: 'small' | 'medium' | 'big'
  xp: number
  description?: string | null
}

export async function publishToLibrary(input: LibraryInput): Promise<void> {
  const { error } = await supabase.from('task_library').insert({
    ...input,
    created_by: (await supabase.auth.getUser()).data.user?.id ?? null,
    shared: true,
  })
  if (error) throw error
}

export async function voteLibrary(id: string): Promise<void> {
  const { error } = await supabase.rpc('vote_library', { p_id: id })
  if (error) throw error
}

export type ChallengeRow = { display_name: string; day_xp: number; done: number; is_me: boolean }

export async function joinChallenge(seed: string): Promise<number | null> {
  const { data, error } = await supabase.rpc('join_challenge', { p_seed: seed })
  if (error || typeof data !== 'number') return null
  return data
}

export async function challengeBoard(seed: string): Promise<ChallengeRow[]> {
  const { data, error } = await supabase.rpc('challenge_board', { p_seed: seed })
  if (error || !data) return []
  return data as ChallengeRow[]
}
