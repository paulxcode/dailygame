let ctx: AudioContext | null = null

function getCtx(): AudioContext | null {
  if (!ctx) {
    try {
      ctx = new AudioContext()
    } catch {
      return null
    }
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

export function soundEnabled(): boolean {
  try {
    return localStorage.getItem('dg_sound') !== 'off'
  } catch {
    return true
  }
}

export function setSoundEnabled(on: boolean) {
  try {
    localStorage.setItem('dg_sound', on ? 'on' : 'off')
  } catch {
  }
}

function beep(freq: number, at: number, dur: number, gain = 0.05) {
  const c = getCtx()
  if (!c) return
  const osc = c.createOscillator()
  const g = c.createGain()
  osc.type = 'square'
  osc.frequency.value = freq
  const t0 = c.currentTime + at
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(g).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.02)
}

export function playCoin() {
  if (!soundEnabled()) return
  beep(880, 0, 0.08)
  beep(1320, 0.06, 0.12, 0.04)
}

export function playLevelUp() {
  if (!soundEnabled()) return
  ;[523, 659, 784, 1047].forEach((f, i) => beep(f, i * 0.09, 0.14))
}

export function playClick() {
  if (!soundEnabled()) return
  beep(440, 0, 0.04, 0.03)
}
