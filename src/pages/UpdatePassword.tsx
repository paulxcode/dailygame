import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function UpdatePassword({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (password.length < 6) {
      setError('Use at least 6 characters.')
      return
    }
    if (password !== confirm) {
      setError('The two passwords do not match.')
      return
    }
    setBusy(true)
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password })
      if (updateError) throw updateError
      onDone()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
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
          <h1 className="pixel glow-cyan text-[16px] text-cyan-300">NEW PASSWORD</h1>
          <p className="pixel text-[8px] uppercase text-slate-400">Choose a new one</p>
        </div>
        <input
          type="password"
          required
          minLength={6}
          aria-label="New password"
          placeholder="new password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="arcade-input w-full px-3 py-2"
        />
        <input
          type="password"
          required
          minLength={6}
          aria-label="Confirm new password"
          placeholder="repeat password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          className="arcade-input w-full px-3 py-2"
        />
        {error && <p className="pixel text-[8px] leading-relaxed text-rose-400">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="arcade-btn w-full bg-emerald-600 px-3 py-3 text-white"
        >
          {busy ? 'Saving…' : 'Save password'}
        </button>
      </form>
    </div>
  )
}
