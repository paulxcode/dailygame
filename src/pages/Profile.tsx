import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { GOALS, goalLabel } from '../lib/types'
import type { GoalTag, Profile as ProfileType, Task, TaskKind } from '../lib/types'
import { levelForXp, levelProgress, rankForLevel, xpForSize } from '../lib/leveling'
import type { TaskSize } from '../lib/leveling'
import { effectsEnabled, setEffectsEnabled } from '../lib/effects'
import { playClick, playCoin, setSoundEnabled, soundEnabled } from '../lib/sfx'
import { todayISO } from '../lib/dates'
import {
  ACCENTS,
  AVATARS,
  AVATAR_COLORS,
  SURFACES,
  avatarColorHex,
  getAccent,
  getAvatar,
  getAvatarColorKey,
  getConfirmRemove,
  getDailyTarget,
  getRandomReminders,
  getReduceMotion,
  getScanlines,
  getStartView,
  getSurface,
  setAccent,
  setAvatar,
  setAvatarColor,
  setConfirmRemove,
  setDailyTarget,
  setRandomReminders,
  setReduceMotion,
  setScanlines,
  setStartView,
  setSurface,
} from '../lib/prefs'
import type { Accent, StartView, Surface } from '../lib/prefs'
import { shieldsFor } from '../lib/shields'
import { achievements } from '../lib/achievements'
import { careerStats, fetchAllCompletions } from '../lib/stats'
import type { CompletionRow } from '../lib/stats'
import { sharePlayerCard } from '../lib/shareCard'
import { seasonTier, seasonWindow, seasonXpFrom } from '../lib/season'
import { deleteAccount, fetchAchievementUnlocks } from '../lib/api'
import { globalQuestSeed, shareQuestUrl } from '../lib/dailyQuest'
import { publishToLibrary, voteLibrary } from '../lib/api'
import { sendReminderSchedule } from '../lib/reminders'
import { starterTasks } from '../lib/starterTasks'
import type { LibraryTask } from '../lib/types'

export default function Profile({
  profile,
  email,
  onProfileChange,
}: {
  profile: ProfileType
  email?: string
  onProfileChange: (p: ProfileType) => void
}) {
  const [view, setView] = useState<'profile' | 'settings'>('profile')
  const [editingName, setEditingName] = useState(false)
  const [nameDraft, setNameDraft] = useState(profile.display_name ?? '')
  const [goals, setGoals] = useState<GoalTag[]>(profile.goals)
  const [goalHint, setGoalHint] = useState<string | null>(null)
  const [emailDraft, setEmailDraft] = useState('')
  const [autostart, setAutostart] = useState(false)
  const [reminderEnabled, setReminderEnabled] = useState(profile.reminder_enabled)
  const [reminderTime, setReminderTime] = useState(profile.reminder_time?.slice(0, 5) ?? '09:00')
  const [randomReminders, setRandomRemindersState] = useState(getRandomReminders())
  const [customTasks, setCustomTasks] = useState<Task[]>([])
  const [community, setCommunity] = useState<LibraryTask[]>([])
  const [title, setTitle] = useState('')
  const [size, setSize] = useState<TaskSize>('small')
  const [kind, setKind] = useState<TaskKind>('recurring')
  const [dueDate, setDueDate] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [soundOn, setSoundOn] = useState(soundEnabled())
  const [fxOn, setFxOn] = useState(effectsEnabled())
  const [completions, setCompletions] = useState<CompletionRow[]>([])
  const [target, setTargetState] = useState(getDailyTarget())
  const [reduceMotion, setReduceMotionState] = useState(getReduceMotion())
  const [startView, setStartViewState] = useState<StartView>(getStartView())
  const [confirmRemove, setConfirmRemoveState] = useState(getConfirmRemove())
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [accent, setAccentState] = useState<Accent>(getAccent())
  const [surface, setSurfaceState] = useState<Surface>(getSurface())
  const [scanlines, setScanlinesState] = useState(getScanlines())
  const [avatar, setAvatarState] = useState<string | null>(getAvatar())
  const [avatarColorKey, setAvatarColorKeyState] = useState(getAvatarColorKey())
  const shields = shieldsFor(profile)
  const [unlocks, setUnlocks] = useState<Record<string, string>>({})
  const avatarColor = avatarColorHex(avatarColorKey)

  async function loadCustomTasks() {
    const { data, error: queryError } = await supabase
      .from('tasks')
      .select('*')
      .eq('user_id', profile.id)
      .is('goal_tag', null)
      .eq('active', true)
      .order('created_at', { ascending: false })
    if (queryError) {
      setError(queryError.message)
      return
    }
    setCustomTasks((data ?? []) as Task[])
  }

  async function loadCommunity() {
    const { data } = await supabase
      .from('task_library')
      .select('*')
      .eq('shared', true)
      .order('votes', { ascending: false })
      .limit(12)
    setCommunity((data ?? []) as LibraryTask[])
  }

  async function addFromCommunity(item: LibraryTask) {
    setBusy(true)
    setError(null)
    try {
      const { error: insertError } = await supabase.from('tasks').insert({
        user_id: profile.id,
        title: item.title,
        size: item.size,
        xp: item.xp,
        kind: 'recurring',
        goal_tag: item.goal_tag,
        description: item.description ?? null,
      })
      if (insertError) throw insertError
      setNotice(`Added “${item.title}” to your tasks.`)
      playCoin()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  async function shareCustomTask(task: Task) {
    setBusy(true)
    setError(null)
    try {
      await publishToLibrary({
        title: task.title,
        goal_tag: task.goal_tag ?? 'general',
        size: task.size,
        xp: task.xp,
        description: task.description ?? null,
      })
      setNotice('Shared to the community library.')
      await loadCommunity()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not share that task')
    } finally {
      setBusy(false)
    }
  }

  async function upvote(item: LibraryTask) {
    try {
      await voteLibrary(item.id)
      await loadCommunity()
    } catch {
    }
  }

  useEffect(() => {
    loadCustomTasks()
    loadCommunity()
    let cancelled = false
    fetchAllCompletions(profile.id)
      .then((rows) => {
        if (!cancelled) setCompletions(rows)
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Could not load stats')
      })
    fetchAchievementUnlocks().then((rows) => {
      if (!cancelled) setUnlocks(rows)
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.id])

  function toggleGoal(tag: GoalTag) {
    setGoals((g) => (g.includes(tag) ? g.filter((x) => x !== tag) : [...g, tag]))
    setGoalHint(GOALS.find((g) => g.tag === tag)?.blurb ?? null)
  }

  async function saveProfile() {
    setBusy(true)
    setError(null)
    try {
      const { data, error: updateError } = await supabase
        .from('profiles')
        .update({
          goals,
          reminder_enabled: reminderEnabled,
          reminder_time: reminderTime,
        })
        .eq('id', profile.id)
        .select('*')
        .single()
      if (updateError) throw updateError
      onProfileChange(data as ProfileType)
      playClick()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  async function addStarterTasks() {
    if (goals.length === 0) {
      setError('Pick a goal first — starter tasks come from your goals.')
      return
    }
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const { data: owned, error: ownedError } = await supabase
        .from('tasks')
        .select('goal_tag')
        .eq('user_id', profile.id)
        .in('goal_tag', goals)
      if (ownedError) throw ownedError
      const covered = new Set(
        ((owned ?? []) as { goal_tag: string | null }[]).map((r) => r.goal_tag),
      )
      const empty = goals.filter((g) => !covered.has(g))
      if (empty.length === 0) {
        setNotice('Every selected goal already has tasks. Edit them on Today.')
        return
      }

      const { data: library } = await supabase
        .from('task_library')
        .select('*')
        .in('goal_tag', empty)
      const rows = (library ?? []) as LibraryTask[]
      const fallback = starterTasks(empty).filter(
        (task) =>
          !rows.some(
            (row) =>
              row.goal_tag === task.goal_tag &&
              row.title.toLowerCase() === task.title.toLowerCase(),
          ),
      )
      const pool = [...rows, ...fallback]
      const picks: LibraryTask[] = []
      for (const goal of empty) {
        picks.push(...pool.filter((t) => t.goal_tag === goal).slice(0, 3))
      }
      if (picks.length === 0) {
        setNotice('No starter tasks for those goals yet — add your own on Today.')
        return
      }

      const { error: insertError } = await supabase.from('tasks').insert(
        picks.map((t) => ({
          user_id: profile.id,
          title: t.title,
          size: t.size,
          xp: t.xp,
          kind: 'recurring' as const,
          goal_tag: t.goal_tag,
          description: t.description ?? null,
        })),
      )
      if (insertError) throw insertError
      setNotice(
        `Added ${picks.length} starter task${picks.length === 1 ? '' : 's'}. Tweak or remove them any time.`,
      )
      playCoin()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add starter tasks')
    } finally {
      setBusy(false)
    }
  }

  async function saveName() {
    const next = nameDraft.trim()
    if (!next) {
      setError('Display name cannot be empty.')
      return
    }
    if (next.length > 100) {
      setError('Keep the display name under 100 characters.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const { data, error: updateError } = await supabase
        .from('profiles')
        .update({ display_name: next })
        .eq('id', profile.id)
        .select('*')
        .single()
      if (updateError) throw updateError
      onProfileChange(data as ProfileType)
      setEditingName(false)
      setNotice('Display name updated.')
      playCoin()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  async function saveEmail() {
    const next = emailDraft.trim()
    if (!next || !next.includes('@')) {
      setError('Enter a valid email address.')
      return
    }
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const { error: authError } = await supabase.auth.updateUser({ email: next })
      if (authError) throw authError
      setEmailDraft('')
      setNotice('Confirmation sent to both addresses. The change applies once you confirm.')
      playCoin()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  async function changePassword() {
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const { error: authError } = await supabase.auth.updateUser({ password: newPassword })
      if (authError) throw authError
      setNewPassword('')
      setConfirmPassword('')
      setNotice('Password updated.')
      playCoin()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  function startEdit(task: Task) {
    setEditingId(task.id)
    setTitle(task.title)
    setSize(task.size)
    setKind(task.kind)
    setDueDate(task.due_date ?? '')
    setError(null)
  }

  function cancelEdit() {
    setEditingId(null)
    setTitle('')
    setSize('small')
    setKind('recurring')
    setDueDate('')
  }

  async function saveTask() {
    if (!title.trim()) {
      setError('Give the task a title.')
      return
    }
    if (kind === 'oneoff' && !dueDate) {
      setError('One-off tasks need a due date.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const fields = {
        title: title.trim(),
        size,
        xp: xpForSize(size),
        kind,
        due_date: kind === 'oneoff' ? dueDate : null,
      }
      const { error: saveError } = editingId
        ? await supabase.from('tasks').update(fields).eq('id', editingId)
        : await supabase.from('tasks').insert({ user_id: profile.id, goal_tag: null, ...fields })
      if (saveError) throw saveError
      cancelEdit()
      await loadCustomTasks()
      playCoin()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  async function removeTask(id: string) {
    if (confirmRemove && !window.confirm('Remove this task? Past completions and XP are kept.')) return
    setBusy(true)
    setError(null)
    try {
      const { error: updateError } = await supabase
        .from('tasks')
        .update({ active: false })
        .eq('id', id)
      if (updateError) throw updateError
      if (editingId === id) cancelEdit()
      await loadCustomTasks()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  async function deleteAllData() {
    const sure = window.confirm(
      'Delete your account? Your profile, tasks, history and login are removed permanently. This cannot be undone.',
    )
    if (!sure) return
    setBusy(true)
    setError(null)
    try {
      await deleteAccount()
      await supabase.auth.signOut()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  async function exportData() {
    setBusy(true)
    setError(null)
    try {
      const [tasksRes, compsRes] = await Promise.all([
        supabase.from('tasks').select('*').eq('user_id', profile.id),
        supabase.from('completions').select('*').eq('user_id', profile.id),
      ])
      if (tasksRes.error) throw tasksRes.error
      if (compsRes.error) throw compsRes.error
      const payload = {
        exported_at: new Date().toISOString(),
        profile,
        tasks: tasksRes.data ?? [],
        completions: compsRes.data ?? [],
      }
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `dailygame-export-${todayISO()}.json`
      a.click()
      URL.revokeObjectURL(url)
      playClick()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  const level = levelForXp(profile.xp_total)
  const progress = levelProgress(profile.xp_total)
  const toNextLevel = progress.span - progress.into
  const career = careerStats(completions, profile.xp_total)
  const totalTasks = career.completions
  const badges = achievements({
    xp: profile.xp_total,
    level,
    longestStreak: profile.longest_streak,
    totalTasks,
    perfectToday: false,
  })
  const nextBadge = badges.find((b) => !b.unlocked && b.id !== 'perfect') ?? null
  const season = seasonWindow(todayISO())
  const seasonXp = seasonXpFrom(completions, season.start)
  const seasonLabel = `SEASON ${season.index} · ${seasonTier(seasonXp)}`
  const initials = (profile.display_name?.trim() || 'P').slice(0, 2).toUpperCase()
  const joined = profile.created_at ? new Date(profile.created_at) : null
  const joinedLabel =
    joined && !Number.isNaN(joined.getTime())
      ? joined.toLocaleDateString('en', { month: 'short', year: 'numeric' })
      : null

  async function shareCard() {
    await sharePlayerCard(
      {
        name: profile.display_name || 'PLAYER',
        level,
        rank: rankForLevel(level),
        streak: profile.current_streak,
        xp: profile.xp_total,
        avatar,
        avatarColor,
        badges: badges.filter((b) => b.unlocked).length,
        badgesTotal: badges.length,
        season: seasonLabel,
      },
      {
        url: shareQuestUrl(
          globalQuestSeed(todayISO()),
          `${window.location.origin}${window.location.pathname}`,
        ),
      },
    )
    playClick()
  }

  const goalButton = (active: boolean) =>
    `border-2 px-3 py-2 text-left text-base transition-colors ${
      active
        ? 'border-black bg-indigo-600 text-white shadow-[2px_2px_0_#000]'
        : 'border-[var(--arcade-border)] bg-[var(--arcade-panel-2)] text-slate-300 hover:border-[var(--arcade-border-hot)]'
    }`

  return (
    <div className="space-y-6">
      {error && (
        <p className="pixel border-2 border-rose-800 bg-rose-950 px-3 py-2 text-[8px] leading-relaxed text-rose-300">
          {error}
        </p>
      )}

      {notice && (
        <p className="pixel border-2 border-emerald-800 bg-emerald-950 px-3 py-2 text-[8px] leading-relaxed text-emerald-300">
          {notice}
        </p>
      )}

      {view === 'profile' ? (
        <>
          <section className="arcade-card arcade-card-hot p-4">
            <div className="flex items-center gap-4">
              <div
                className={`flex h-16 w-16 shrink-0 items-center justify-center border-2 border-[var(--arcade-cyan)] text-[var(--arcade-cyan)] shadow-[0_0_14px_rgba(34,211,238,0.5)] ${
                  avatar ? 'text-[30px]' : 'pixel text-[14px]'
                }`}
                style={{ backgroundColor: avatarColor }}
              >
                {avatar ?? initials}
              </div>
              <div className="min-w-0 flex-1">
                {editingName ? (
                  <div className="space-y-2">
                    <input
                      autoFocus
                      aria-label="Display name"
                      value={nameDraft}
                      maxLength={100}
                      onChange={(e) => setNameDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') saveName()
                        if (e.key === 'Escape') setEditingName(false)
                      }}
                      className="arcade-input w-full px-2 py-1 text-sm"
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={saveName}
                        disabled={busy}
                        className="arcade-btn bg-emerald-600 px-2 py-2 text-white"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => {
                          setEditingName(false)
                          setNameDraft(profile.display_name ?? '')
                          setError(null)
                        }}
                        className="arcade-btn bg-slate-700 px-2 py-2 text-white"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <p className="pixel min-w-0 truncate text-[12px] text-white">
                      {profile.display_name || 'PLAYER'}
                    </p>
                    <button
                      onClick={() => {
                        setNameDraft(profile.display_name ?? '')
                        setEditingName(true)
                      }}
                      aria-label="Edit display name"
                      title="Edit display name"
                      className="pixel shrink-0 border-2 border-[var(--arcade-border)] bg-[var(--arcade-panel-2)] px-2 py-1 text-[8px] uppercase text-slate-300 hover:border-[var(--arcade-border-hot)] hover:text-[var(--arcade-cyan)]"
                    >
                      Edit
                    </button>
                  </div>
                )}
                <p className="pixel mt-2 text-[8px] uppercase text-amber-300">
                  {rankForLevel(level)} · Lv {level}
                </p>
                {joinedLabel && (
                  <p className="mt-1 text-sm text-slate-400">Member since {joinedLabel}</p>
                )}
                <div className="mt-2">
                  <div className="xp-track">
                    <div className="xp-fill" style={{ width: `${progress.pct}%` }} />
                  </div>
                  <p className="pixel mt-1 text-[8px] uppercase text-slate-400">
                    {toNextLevel} XP to Lv {progress.level + 1}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setView('settings')}
                className="arcade-btn bg-slate-700 px-3 py-2 text-white"
              >
                Settings
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <MiniStat label="XP" value={profile.xp_total} accent="text-amber-300" />
              <MiniStat label="Streak" value={profile.current_streak} accent="text-orange-300" />
              <MiniStat label="Longest" value={profile.longest_streak} accent="text-emerald-300" />
              <MiniStat label="Shields" value={shields} accent="text-[var(--arcade-cyan)]" />
            </div>
            {nextBadge && (
              <p className="mt-3 text-sm text-slate-400">
                Next badge: <span className="text-amber-300">{nextBadge.label}</span> ·{' '}
                {nextBadge.progress}/{nextBadge.target}
              </p>
            )}
            {badges.some((b) => b.unlocked) && (
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {badges
                  .filter((b) => b.unlocked)
                  .slice(0, 4)
                  .map((b) => (
                    <div
                      key={b.id}
                      className="border-2 border-amber-400 bg-amber-950/40 p-2 text-center"
                    >
                      <p className="pixel text-[8px] uppercase text-amber-300">{b.label}</p>
                      <p className="mt-1 text-xs text-slate-400">
                        {unlocks[b.id]
                          ? new Date(unlocks[b.id]).toLocaleDateString('en', {
                              month: 'short',
                              day: 'numeric',
                            })
                          : 'Just now'}
                      </p>
                    </div>
                  ))}
              </div>
            )}
            <button
              onClick={shareCard}
              className="arcade-btn mt-3 w-full bg-[var(--arcade-cyan)] px-3 py-2 text-slate-950"
            >
              Share card
            </button>
          </section>

          <section className="arcade-card space-y-2 p-4">
            <h2 className="pixel text-[10px] uppercase text-cyan-300">Career</h2>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <MiniStat label="Done" value={career.completions} accent="text-emerald-300" />
              <MiniStat label="Active days" value={career.activeDays} accent="text-[var(--arcade-cyan)]" />
              <MiniStat label="Best XP day" value={career.bestDayXp} accent="text-amber-300" />
              <MiniStat label="Avg XP/day" value={career.avgXpPerDay} accent="text-orange-300" />
            </div>
          </section>

          <section className="arcade-card space-y-3 p-4">
            <h2 className="pixel text-[10px] uppercase text-cyan-300">Profile</h2>
          <p className="text-sm text-slate-400">
            Display name is edited from the card above. This form saves your goals and reminder.
          </p>
          <div>
            <p className="mb-2 text-sm text-slate-400">Goals</p>
            <div className="grid grid-cols-2 gap-2">
              {GOALS.map((g) => (
                <button
                  key={g.tag}
                  type="button"
                  aria-pressed={goals.includes(g.tag)}
                  onClick={() => toggleGoal(g.tag)}
                  className={goalButton(goals.includes(g.tag))}
                >
                  {g.label}
                </button>
              ))}
            </div>
            <p className="mt-2 min-h-[2.5rem] text-sm leading-snug text-slate-400">
              {goalHint ?? 'Tap a goal to see why it is worth your time.'}
            </p>
            <p className="text-xs text-slate-500">All optional. Zero goals is a valid lifestyle.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={saveProfile}
              disabled={busy}
              className="arcade-btn bg-indigo-600 px-4 py-3 text-white"
            >
              Save
            </button>
            <button
              onClick={addStarterTasks}
              disabled={busy}
              className="arcade-btn bg-slate-700 px-4 py-3 text-white"
            >
              Add starter tasks
            </button>
          </div>
          <p className="text-xs text-slate-500">
            Picked a goal late? This adds three starter tasks for any goal that has none yet.
          </p>
          </section>
        </>
      ) : (
        <>
          <div className="flex items-center justify-between gap-2">
            <h2 className="pixel text-[10px] uppercase text-cyan-300">Settings</h2>
            <button
              onClick={() => setView('profile')}
              className="arcade-btn bg-slate-700 px-3 py-2 text-white"
            >
              Back
            </button>
          </div>

          <section className="arcade-card space-y-3 p-4">
            <h2 className="pixel text-[10px] uppercase text-cyan-300">Account</h2>
            <p className="text-sm text-slate-400">
              Email: <span className="text-slate-200">{email ?? '—'}</span>
            </p>
            <p className="text-sm text-slate-400">
              Timezone:{' '}
              <span className="text-slate-200">{profile.timezone ?? 'syncing on next load'}</span>
            </p>
            <input
              type="password"
              autoComplete="new-password"
              aria-label="New password"
              placeholder="New password (min 8)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="arcade-input w-full px-3 py-2"
            />
            <input
              type="password"
              autoComplete="new-password"
              aria-label="Confirm new password"
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="arcade-input w-full px-3 py-2"
            />
            <div className="flex flex-wrap items-center gap-3">
              <label className="block text-sm text-slate-300">
                Email
                <input
                  type="email"
                  value={emailDraft}
                  onChange={(e) => setEmailDraft(e.target.value)}
                  placeholder={email ?? 'you@example.com'}
                  className="arcade-input mt-1 w-full px-3 py-2"
                />
              </label>
              <button
                onClick={saveEmail}
                disabled={busy || !emailDraft.trim()}
                className="arcade-btn bg-slate-700 px-4 py-2 text-white"
              >
                Update email
              </button>
              <button
                onClick={changePassword}
                disabled={busy || !newPassword}
                className="arcade-btn bg-indigo-600 px-4 py-3 text-white"
              >
                Change password
              </button>
              <button
                onClick={() => supabase.auth.signOut()}
                className="pixel text-[8px] uppercase text-slate-400 hover:text-rose-400"
              >
                Sign out
              </button>
            </div>
          </section>

          {window.desktop && (
            <section className="arcade-card space-y-3 p-4">
              <h2 className="pixel text-[10px] uppercase text-cyan-300">Desktop</h2>
              <label className="flex items-center gap-2 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={autostart}
                  onChange={(e) => {
                    const next = e.target.checked
                    setAutostart(next)
                    window.desktop?.setAutostart(next).then(setAutostart)
                  }}
                />
                Start DailyGame when I log in
              </label>
              <p className="text-xs text-slate-500">
                Reminders and the tray icon need the app running, so this keeps them alive.
              </p>
            </section>
          )}

          <section className="arcade-card space-y-3 p-4">
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={reminderEnabled}
                  onChange={(e) => setReminderEnabled(e.target.checked)}
                />
                Daily reminder
              </label>
              <input
                type="time"
                aria-label="Reminder time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="arcade-input px-2 py-1"
              />
              <label className="flex items-center gap-2 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={randomReminders}
                  onChange={(e) => {
                    const on = e.target.checked
                    setRandomRemindersState(on)
                    setRandomReminders(on)
                    sendReminderSchedule(profile)
                  }}
                />
                Random reminders
              </label>
              {window.desktop && (
                <button
                  onClick={() => window.desktop?.testNotification()}
                  className="pixel text-[8px] uppercase text-slate-400 hover:text-[var(--arcade-cyan)]"
                >
                  Test notification
                </button>
              )}
            </div>
            <p className="text-xs text-slate-500">
              Random reminders drop surprise nudges between 8am and 9pm, only while tasks are
              still waiting. Turn it off whenever the goblin energy is too much.
            </p>
            {window.desktop && (
              <p className="text-xs text-slate-500">
                Closing the window keeps dailygame in the tray, so reminders still fire.
              </p>
            )}
            <button
              onClick={saveProfile}
              disabled={busy}
              className="arcade-btn bg-indigo-600 px-4 py-3 text-white"
            >
              Save
            </button>
          </section>

          <section className="arcade-card space-y-4 p-4">
            <h2 className="pixel text-[10px] uppercase text-cyan-300">Theme</h2>
            <div>
              <p className="mb-2 text-sm text-slate-300">Surface</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {SURFACES.map((s) => (
                  <button
                    key={s.key}
                    onClick={() => {
                      setSurfaceState(s.key)
                      setSurface(s.key)
                    }}
                    aria-pressed={surface === s.key}
                    className={`border-2 p-2 text-left transition-colors ${
                      surface === s.key
                        ? 'border-[var(--arcade-cyan)] bg-[var(--arcade-panel-2)]'
                        : 'border-[var(--arcade-border)] bg-[var(--arcade-panel-2)] hover:border-[var(--arcade-border-hot)]'
                    }`}
                  >
                    <span className="flex gap-1">
                      <span className="h-4 w-4 border border-black/50" style={{ backgroundColor: s.vars.bg }} />
                      <span className="h-4 w-4 border border-black/50" style={{ backgroundColor: s.vars.panel }} />
                      <span className="h-4 w-4 border border-black/50" style={{ backgroundColor: s.vars.panel2 }} />
                      <span className="h-4 w-4 border border-black/50" style={{ backgroundColor: s.vars.borderHot }} />
                    </span>
                    <span className="mt-1 block text-sm text-slate-300">{s.label}</span>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm text-slate-300">Accent</p>
              <div className="flex flex-wrap gap-2">
                {ACCENTS.map((a) => (
                  <button
                    key={a.key}
                    onClick={() => {
                      setAccentState(a.key)
                      setAccent(a.key)
                    }}
                    aria-pressed={accent === a.key}
                    aria-label={a.label}
                    title={a.label}
                    className={`h-9 w-9 border-2 ${
                      accent === a.key ? 'border-white' : 'border-[var(--arcade-border)]'
                    }`}
                    style={{ backgroundColor: a.color }}
                  />
                ))}
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-300">
              <input
                type="checkbox"
                checked={scanlines}
                onChange={(e) => {
                  setScanlinesState(e.target.checked)
                  setScanlines(e.target.checked)
                }}
              />
              CRT scanlines
            </label>
          </section>

          <section className="arcade-card space-y-3 p-4">
            <h2 className="pixel text-[10px] uppercase text-cyan-300">Preferences</h2>
            <label className="flex items-center gap-2 text-sm text-slate-300">
              <input
                type="checkbox"
                checked={soundOn}
                onChange={(e) => {
                  setSoundOn(e.target.checked)
                  setSoundEnabled(e.target.checked)
                  if (e.target.checked) playCoin()
                }}
              />
              Sound effects
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-300">
              <input
                type="checkbox"
                checked={fxOn}
                onChange={(e) => {
                  setFxOn(e.target.checked)
                  setEffectsEnabled(e.target.checked)
                }}
              />
              Screen effects (confetti, shake)
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-300">
              <input
                type="checkbox"
                checked={reduceMotion}
                onChange={(e) => {
                  setReduceMotionState(e.target.checked)
                  setReduceMotion(e.target.checked)
                }}
              />
              Reduce motion
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-300">
              <input
                type="checkbox"
                checked={confirmRemove}
                onChange={(e) => {
                  setConfirmRemoveState(e.target.checked)
                  setConfirmRemove(e.target.checked)
                }}
              />
              Confirm before removing tasks
            </label>
            <label className="flex items-center justify-between gap-2 text-sm text-slate-300">
              Daily target
              <input
                type="number"
                min={1}
                max={20}
                value={target}
                onChange={(e) => {
                  const n = Number(e.target.value)
                  setTargetState(n)
                  setDailyTarget(n)
                }}
                className="arcade-input w-20 px-2 py-1"
              />
            </label>
            <label className="flex items-center justify-between gap-2 text-sm text-slate-300">
              Start view
              <select
                value={startView}
                onChange={(e) => {
                  const v = e.target.value as StartView
                  setStartViewState(v)
                  setStartView(v)
                }}
                className="arcade-input px-2 py-1"
              >
                <option value="today">Today</option>
                <option value="dashboard">Dashboard</option>
              </select>
            </label>
            <div>
              <p className="mb-1 text-sm text-slate-300">Avatar</p>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => {
                    setAvatarState(null)
                    setAvatar(null)
                  }}
                  aria-pressed={avatar === null}
                  className={`border-2 px-2 py-1 text-sm ${
                    avatar === null
                      ? 'border-white bg-slate-700 text-white'
                      : 'border-[var(--arcade-border)] text-slate-300'
                  }`}
                >
                  None
                </button>
                {AVATARS.map((a) => (
                  <button
                    key={a}
                    onClick={() => {
                      setAvatarState(a)
                      setAvatar(a)
                    }}
                    aria-pressed={avatar === a}
                    className={`border-2 px-2 py-1 text-lg ${
                      avatar === a
                        ? 'border-white bg-slate-700'
                        : 'border-[var(--arcade-border)]'
                    }`}
                  >
                    {a}
                  </button>
                ))}
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {AVATAR_COLORS.map((c) => (
                  <button
                    key={c.key}
                    onClick={() => {
                      setAvatarColorKeyState(c.key)
                      setAvatarColor(c.key)
                    }}
                    aria-pressed={avatarColorKey === c.key}
                    aria-label={`Avatar color ${c.label}`}
                    className={`h-6 w-6 border-2 ${
                      avatarColorKey === c.key
                        ? 'border-white'
                        : 'border-[var(--arcade-border)]'
                    }`}
                    style={{ backgroundColor: c.color }}
                  />
                ))}
              </div>
            </div>
          </section>

          <section className="arcade-card space-y-3 p-4">
            <h2 className="pixel text-[10px] uppercase text-cyan-300">About</h2>
            <p className="text-sm text-slate-400">dailygame v{__APP_VERSION__}</p>
            <div className="text-sm text-slate-400">
              <p className="mb-1 text-slate-300">Today shortcuts</p>
              <ul className="space-y-1">
                <li>
                  <span className="text-[var(--arcade-cyan)]">1–9</span> toggle a task
                </li>
                <li>
                  <span className="text-[var(--arcade-cyan)]">N</span> new task
                </li>
                <li>
                  <span className="text-[var(--arcade-cyan)]">/</span> search
                </li>
              </ul>
            </div>
            <div className="flex flex-wrap gap-3">
              <a href="#privacy" className="pixel text-[8px] uppercase text-slate-400 hover:text-[var(--arcade-cyan)]">
                Privacy
              </a>
              <a href="#terms" className="pixel text-[8px] uppercase text-slate-400 hover:text-[var(--arcade-cyan)]">
                Terms
              </a>
              <a
                href="mailto:trifanpaul99@gmail.com"
                className="pixel text-[8px] uppercase text-slate-400 hover:text-[var(--arcade-cyan)]"
              >
                Contact
              </a>
            </div>
          </section>

          <section className="arcade-card space-y-3 p-4">
            <h2 className="pixel text-[10px] uppercase text-cyan-300">Custom tasks</h2>
            {editingId && (
              <p className="text-sm text-amber-300">Editing: {title || 'task'}</p>
            )}
            <input
              aria-label="Task title"
              placeholder="Task title"
              value={title}
              maxLength={200}
              onChange={(e) => setTitle(e.target.value)}
              className="arcade-input w-full px-3 py-2"
            />
            <div className="flex flex-wrap gap-2">
              <select
                aria-label="Task size"
                value={size}
                onChange={(e) => setSize(e.target.value as TaskSize)}
                className="arcade-input px-2 py-1"
              >
                <option value="small">Small (+5)</option>
                <option value="medium">Medium (+10)</option>
                <option value="big">Big (+20)</option>
              </select>
              <select
                aria-label="Task type"
                value={kind}
                onChange={(e) => setKind(e.target.value as TaskKind)}
                className="arcade-input px-2 py-1"
              >
                <option value="recurring">Recurring daily</option>
                <option value="oneoff">One-off</option>
              </select>
              {kind === 'oneoff' && (
                <input
                  type="date"
                  aria-label="Due date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="arcade-input px-2 py-1"
                />
              )}
              <button
                onClick={saveTask}
                disabled={busy}
                className="arcade-btn bg-emerald-600 px-3 py-2 text-white"
              >
                {editingId ? 'Save' : 'Add'}
              </button>
              {editingId && (
                <button
                  onClick={cancelEdit}
                  disabled={busy}
                  className="arcade-btn bg-slate-700 px-3 py-2 text-white"
                >
                  Cancel
                </button>
              )}
            </div>

            <ul className="divide-y-2 divide-[var(--arcade-border)]">
              {customTasks.length === 0 && (
                <li className="py-2 text-sm text-slate-400">No custom tasks yet.</li>
              )}
              {customTasks.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span>
                    {t.title}{' '}
                    <span className="text-xs text-slate-400">
                      ({t.kind === 'oneoff' ? `one-off ${t.due_date ?? ''}` : 'daily'}, +{t.xp})
                    </span>
                  </span>
                  <span className="flex gap-2">
                    <button
                      onClick={() => startEdit(t)}
                      disabled={busy}
                      className="pixel text-[8px] uppercase text-slate-400 hover:text-[var(--arcade-cyan)]"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => shareCustomTask(t)}
                      disabled={busy}
                      className="pixel text-[8px] uppercase text-slate-400 hover:text-amber-300"
                    >
                      Share
                    </button>
                    <button
                      onClick={() => removeTask(t.id)}
                      disabled={busy}
                      className="pixel text-[8px] uppercase text-slate-400 hover:text-rose-400"
                    >
                      Remove
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="arcade-card space-y-3 p-4">
            <h2 className="pixel text-[10px] uppercase text-cyan-300">Community library</h2>
            <p className="text-sm text-slate-400">
              Tasks other players shared. Vote for the ones that work, or add one to your day.
            </p>
            {community.length === 0 ? (
              <p className="text-sm text-slate-500">
                Nothing shared yet. Use “Share” on a custom task to seed the library.
              </p>
            ) : (
              <ul className="divide-y-2 divide-[var(--arcade-border)]">
                {community.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-2 text-sm"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block">
                        {item.title}{' '}
                        <span className="text-xs text-slate-500">
                          ({goalLabel(item.goal_tag)}, {item.size}, +{item.xp})
                        </span>
                      </span>
                      {item.description && (
                        <span className="mt-0.5 block text-xs leading-tight text-slate-400">
                          {item.description}
                        </span>
                      )}
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      <button
                        onClick={() => upvote(item)}
                        aria-label={`Upvote ${item.title}`}
                        className="pixel border-2 border-[var(--arcade-border)] px-2 py-1 text-[8px] uppercase text-slate-300 hover:border-[var(--arcade-cyan)]"
                      >
                        ▲ {item.votes ?? 0}
                      </button>
                      <button
                        onClick={() => addFromCommunity(item)}
                        disabled={busy}
                        className="arcade-btn bg-emerald-600 px-2 py-1 text-white"
                      >
                        Add
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="arcade-card space-y-3 p-4">
            <h2 className="pixel text-[10px] uppercase text-cyan-300">Data</h2>
            <p className="text-sm text-slate-400">
              Download a JSON copy of your profile, tasks and completions.
            </p>
            <button
              onClick={exportData}
              disabled={busy}
              className="arcade-btn bg-cyan-600 px-4 py-3 text-slate-950"
            >
              Export my data
            </button>
          </section>

          <section className="border-2 border-rose-800 bg-rose-950/40 p-4 shadow-[4px_4px_0_#000]">
            <h2 className="pixel text-[10px] uppercase text-rose-200">Danger zone</h2>
            <p className="mt-2 text-sm text-rose-200/90">
              Deletes your profile, tasks, completion history and login. Your email address is freed
              up, so you can register again later. This cannot be undone — export first if you want a
              copy.
            </p>
            <button
              onClick={deleteAllData}
              disabled={busy}
              className="arcade-btn mt-3 bg-rose-600 px-4 py-3 text-white"
            >
              Delete my account
            </button>
          </section>
        </>
      )}
    </div>
  )
}

function MiniStat({ label, value, accent }: { label: string; value: number; accent: string }) {
  return (
    <div className="border-2 border-[var(--arcade-border)] bg-[var(--arcade-panel-2)] p-2 text-center">
      <p className="pixel text-[8px] uppercase text-slate-400">{label}</p>
      <p className={`pixel mt-1 text-[13px] ${accent}`}>{value}</p>
    </div>
  )
}
