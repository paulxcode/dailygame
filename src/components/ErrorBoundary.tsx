import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'

type Props = { children: ReactNode }
type State = { error: Error | null }

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('dailygame crashed:', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <div className="scanlines" aria-hidden="true" />
        <div role="alert" className="arcade-card arcade-card-hot w-full max-w-md space-y-4 p-6">
          <p className="pixel glow-amber text-[14px] text-amber-300">GAME OVER</p>
          <p className="text-sm text-slate-300">
            Something broke on this screen. Your tasks and streak are safe — they live on the
            server, not in this window.
          </p>
          <p className="border-2 border-rose-800 bg-rose-950 px-2 py-1 text-xs text-rose-300">
            {this.state.error.message}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button
              onClick={() => this.setState({ error: null })}
              className="arcade-btn bg-[var(--arcade-cyan)] px-4 py-3 text-slate-950"
            >
              Try again
            </button>
            <button
              onClick={() => window.location.reload()}
              className="arcade-btn bg-indigo-600 px-4 py-3 text-white"
            >
              Restart
            </button>
          </div>
        </div>
      </div>
    )
  }
}
