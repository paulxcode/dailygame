import { Suspense, lazy, useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import { ensureProfile } from './lib/profile'
import { claimWeeklyShield, flushQueue, syncTimezone } from './lib/api'
import { getStartView } from './lib/prefs'
import { sendReminderSchedule } from './lib/reminders'
import type { Profile } from './lib/types'
import Auth from './pages/Auth'
import Onboarding from './pages/Onboarding'
import Today from './pages/Today'
import UpdatePassword from './pages/UpdatePassword'
import Legal from './pages/Legal'

const Dashboard = lazy(() => import('./pages/Dashboard'))
const History = lazy(() => import('./pages/History'))
const ProfilePage = lazy(() => import('./pages/Profile'))

type View = 'today' | 'dashboard' | 'history' | 'profile'

export default function App() {
  const [authReady, setAuthReady] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [email, setEmail] = useState<string | undefined>(undefined)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [profileError, setProfileError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [view, setView] = useState<View>(() => getStartView())
  const [hash, setHash] = useState(() => window.location.hash)
  const [recovery, setRecovery] = useState(() => window.location.hash.includes('type=recovery'))

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUserId(data.session?.user.id ?? null)
      setEmail(data.session?.user.email ?? undefined)
      setAuthReady(true)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id ?? null)
      setEmail(session?.user.email ?? undefined)
      setAuthReady(true)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!userId) {
      setProfile(null)
      setProfileError(null)
      return
    }
    let cancelled = false
    setLoading(true)
    setProfileError(null)
    ensureProfile(userId, email)
      .then((p) => {
        if (!cancelled) setProfile(p)
      })
      .catch((e) => {
        if (!cancelled) setProfileError(e instanceof Error ? e.message : 'Could not load profile')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [userId, email, reloadKey])

  useEffect(() => {
    if (!profile) return
    let cancelled = false
    Promise.all([syncTimezone(profile), claimWeeklyShield()])
      .then(([tz, shield]) => {
        if (cancelled) return
        const next = shield ?? tz
        if (!next) return
        if (next.timezone !== profile.timezone || next.shields !== profile.shields) {
          setProfile(next)
        }
      })
      .catch(() => {
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id])

  useEffect(() => {
    if (!window.desktop) return
    if (profile) sendReminderSchedule(profile)
    else window.desktop.reportPending(0)
  }, [profile?.reminder_enabled, profile?.reminder_time, profile?.id])

  useEffect(() => {
    return window.desktop?.onNavigate?.(() => setView('today'))
  }, [])

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    const flush = () => {
      flushQueue()
        .then((applied) => {
          if (!cancelled && applied > 0) setReloadKey((k) => k + 1)
        })
        .catch(() => {
        })
    }
    flush()
    window.addEventListener('online', flush)
    return () => {
      cancelled = true
      window.removeEventListener('online', flush)
    }
  }, [userId])

  useEffect(() => {
    const onHash = () => setHash(window.location.hash)
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  if (hash === '#privacy' || hash === '#terms') {
    return (
      <Legal
        kind={hash === '#privacy' ? 'privacy' : 'terms'}
        onBack={() => {
          window.location.hash = ''
        }}
      />
    )
  }
  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <span className="pixel blink text-[10px] text-cyan-300">LOADING…</span>
      </div>
    )
  }
  if (!userId) return <Auth />
  if (recovery) {
    return (
      <UpdatePassword
        onDone={() => {
          window.location.hash = ''
          setHash('')
          setRecovery(false)
        }}
      />
    )
  }
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <span className="pixel blink text-[10px] text-cyan-300">LOADING PLAYER…</span>
      </div>
    )
  }
  if (profileError) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6">
        <p className="pixel text-[9px] leading-relaxed text-rose-400">ERROR: {profileError}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <button
            onClick={() => setReloadKey((k) => k + 1)}
            className="arcade-btn bg-indigo-600 px-4 py-3 text-white"
          >
            Retry
          </button>
          <button
            onClick={() => supabase.auth.signOut()}
            className="arcade-btn bg-slate-700 px-4 py-3 text-white"
          >
            Sign out
          </button>
        </div>
      </div>
    )
  }
  if (!profile) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <span className="pixel blink text-[10px] text-cyan-300">LOADING PLAYER…</span>
      </div>
    )
  }
  if (!profile.onboarded) return <Onboarding profile={profile} onDone={setProfile} />

  return (
    <div className="relative min-h-screen">
      <div className="scanlines" aria-hidden="true" />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:border-2 focus:border-black focus:bg-indigo-600 focus:px-3 focus:py-2 focus:text-sm focus:font-semibold"
      >
        Skip to content
      </a>
      <header className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-2 px-4 py-4">
        <h1 className="pixel glow-cyan text-[11px] text-[var(--arcade-cyan)]">DAILYGAME</h1>
        <nav className="flex flex-wrap gap-1">
          {(['today', 'dashboard', 'history', 'profile'] as View[]).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`pixel border-2 px-2 py-2 text-[8px] uppercase transition-colors ${
                view === v
                  ? 'border-black bg-[var(--arcade-cyan)] text-slate-950 shadow-[2px_2px_0_#000]'
                  : 'border-transparent text-slate-400 hover:text-[var(--arcade-cyan)]'
              }`}
            >
              {v}
            </button>
          ))}
        </nav>
        <button
          onClick={() => supabase.auth.signOut()}
          className="pixel text-[8px] uppercase text-slate-400 hover:text-rose-400"
        >
          Log out
        </button>
      </header>
      <main id="main" className="mx-auto max-w-2xl px-4 pb-16">
        <div key={view} className="page-enter">
          <Suspense
            fallback={
              <p className="arcade-card pixel blink p-4 text-[8px] text-cyan-300">LOADING…</p>
            }
          >
            {view === 'today' && <Today profile={profile} onProfileChange={setProfile} />}
            {view === 'dashboard' && (
              <Dashboard profile={profile} onGoToToday={() => setView('today')} />
            )}
            {view === 'history' && <History profile={profile} />}
            {view === 'profile' && (
              <ProfilePage profile={profile} email={email} onProfileChange={setProfile} />
            )}
          </Suspense>
        </div>
      </main>
      <footer className="mx-auto flex max-w-2xl gap-4 px-4 pb-8">
        <a href="#privacy" className="pixel text-[8px] uppercase text-slate-500 hover:text-[var(--arcade-cyan)]">Privacy</a>
        <a href="#terms" className="pixel text-[8px] uppercase text-slate-500 hover:text-[var(--arcade-cyan)]">Terms</a>
      </footer>
    </div>
  )
}
