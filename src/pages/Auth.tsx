import { useState } from 'react'
import { supabase } from '../lib/supabase'
import Turnstile from '../components/Turnstile'

const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined

type Mode = 'login' | 'signup' | 'reset'

export default function Auth() {
  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [consent, setConsent] = useState(false)
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const [captchaAttempt, setCaptchaAttempt] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setNotice(null)
    if (mode === 'signup' && !consent) {
      setError('Please accept the Terms and Privacy Policy.')
      return
    }
    if (siteKey && !captchaToken) {
      setError('Please complete the verification.')
      return
    }
    if (mode === 'signup' && consent) {
      try {
        localStorage.setItem('dg_terms_accepted_at', new Date().toISOString())
      } catch {
      }
    }
    setBusy(true)
    try {
      const options = siteKey ? { captchaToken: captchaToken ?? undefined } : undefined
      if (mode === 'reset') {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}${window.location.pathname}`,
        })
        if (resetError) setError(resetError.message)
        else setNotice('Check your email for a reset link. It expires in an hour.')
      } else {
        const result =
          mode === 'signup'
            ? await supabase.auth.signUp({ email, password, options })
            : await supabase.auth.signInWithPassword({ email, password, options })
        if (result.error) {
          setError(result.error.message)
        } else if (mode === 'signup') {
          if (result.data.user && !result.data.session) {
            setNotice('Check your email to confirm your account.')
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      if (siteKey) {
        setCaptchaToken(null)
        setCaptchaAttempt((n) => n + 1)
      }
      setBusy(false)
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center gap-4 p-6">
      <div className="scanlines" aria-hidden="true" />
      <form
        onSubmit={submit}
        className="arcade-card arcade-card-hot page-enter w-full max-w-sm space-y-4 p-6"
      >
        <div className="space-y-2 border-b-2 border-[var(--arcade-border)] pb-3 text-center">
          <h1 className="pixel glow-cyan text-[18px] text-cyan-300">DAILYGAME</h1>
          {mode === 'login' && (
            <p className="pixel blink text-[8px] uppercase text-amber-300">► Press start ◄</p>
          )}
          {mode === 'signup' && (
            <p className="pixel text-[8px] uppercase text-slate-400">New player</p>
          )}
          {mode === 'reset' && (
            <p className="pixel text-[8px] uppercase text-slate-400">Password recovery</p>
          )}
        </div>

        <input
          type="email"
          required
          maxLength={254}
          aria-label="Email"
          placeholder="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="arcade-input w-full px-3 py-2"
        />
        {mode !== 'reset' && (
          <input
            type="password"
            required
            minLength={6}
            aria-label="Password"
            placeholder="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="arcade-input w-full px-3 py-2"
          />
        )}
        {mode === 'login' && (
          <button
            type="button"
            onClick={() => {
              setMode('reset')
              setError(null)
              setNotice(null)
            }}
            className="pixel text-[8px] uppercase text-slate-500 hover:text-cyan-300"
          >
            Forgot password?
          </button>
        )}
        {mode === 'signup' && (
          <label className="flex items-start gap-2 text-sm text-slate-400">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-1"
            />
            <span>
              I agree to the{' '}
              <a href="#terms" className="text-cyan-300 underline hover:text-cyan-200">Terms</a> and{' '}
              <a href="#privacy" className="text-cyan-300 underline hover:text-cyan-200">Privacy Policy</a>.
            </span>
          </label>
        )}
        {siteKey && <Turnstile key={captchaAttempt} onToken={setCaptchaToken} />}
        {error && <p className="pixel text-[8px] leading-relaxed text-rose-400">{error}</p>}
        {notice && <p className="pixel text-[8px] leading-relaxed text-emerald-400">{notice}</p>}
        <button
          type="submit"
          disabled={busy}
          className="arcade-btn w-full bg-indigo-600 px-3 py-3 text-white"
        >
          {busy
            ? 'Loading…'
            : mode === 'login'
              ? 'Log in'
              : mode === 'signup'
                ? 'Sign up'
                : 'Send reset link'}
        </button>
        <button
          type="button"
          onClick={() => {
            setMode(mode === 'login' ? 'signup' : 'login')
            setError(null)
            setNotice(null)
          }}
          className="pixel w-full text-[8px] uppercase text-cyan-300 hover:text-cyan-200"
        >
          {mode === 'login' ? 'Need an account? Sign up' : 'Have an account? Log in'}
        </button>
      </form>
      <div className="flex gap-4">
        <a href="#privacy" className="pixel text-[8px] uppercase text-slate-500 hover:text-cyan-300">Privacy</a>
        <a href="#terms" className="pixel text-[8px] uppercase text-slate-500 hover:text-cyan-300">Terms</a>
      </div>
    </div>
  )
}
