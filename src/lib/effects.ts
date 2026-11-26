export function effectsEnabled(): boolean {
  try {
    return localStorage.getItem('dg_effects') !== 'off'
  } catch {
    return true
  }
}

export function setEffectsEnabled(on: boolean) {
  try {
    localStorage.setItem('dg_effects', on ? 'on' : 'off')
  } catch {
  }
}
