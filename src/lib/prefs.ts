export type Accent =
  | 'cyan'
  | 'emerald'
  | 'amber'
  | 'pink'
  | 'violet'
  | 'lime'
  | 'orange'
  | 'rose'

export const ACCENTS: { key: Accent; label: string; color: string }[] = [
  { key: 'cyan', label: 'Cyan', color: '#22d3ee' },
  { key: 'emerald', label: 'Emerald', color: '#34d399' },
  { key: 'amber', label: 'Amber', color: '#fbbf24' },
  { key: 'pink', label: 'Pink', color: '#f472b6' },
  { key: 'violet', label: 'Violet', color: '#a78bfa' },
  { key: 'lime', label: 'Lime', color: '#a3e635' },
  { key: 'orange', label: 'Orange', color: '#fb923c' },
  { key: 'rose', label: 'Rose', color: '#fb7185' },
]

export type Surface = 'noir' | 'violet' | 'forest' | 'ember' | 'ice'

export type SurfaceVars = {
  bg: string
  panel: string
  panel2: string
  border: string
  borderHot: string
}

export const SURFACES: { key: Surface; label: string; vars: SurfaceVars }[] = [
  {
    key: 'noir',
    label: 'Noir',
    vars: { bg: '#070b16', panel: '#0e1526', panel2: '#131c33', border: '#2a3a63', borderHot: '#3d5391' },
  },
  {
    key: 'violet',
    label: 'Ultraviolet',
    vars: { bg: '#0c0718', panel: '#150c26', panel2: '#1d1233', border: '#3a2a5e', borderHot: '#55408a' },
  },
  {
    key: 'forest',
    label: 'Deep Forest',
    vars: { bg: '#04120c', panel: '#0a1c14', panel2: '#10281d', border: '#24483a', borderHot: '#356a52' },
  },
  {
    key: 'ember',
    label: 'Ember',
    vars: { bg: '#140a06', panel: '#1f120b', panel2: '#2a1911', border: '#4a2c1c', borderHot: '#6b4126' },
  },
  {
    key: 'ice',
    label: 'Glacier',
    vars: { bg: '#0a1220', panel: '#101d33', panel2: '#16263f', border: '#2b4b73', borderHot: '#3f6fa6' },
  },
]

export const AVATARS = ['🕹️', '👾', '🐉', '🦊', '🤖', '🚀', '⚔️', '🔥']

export const AVATAR_COLORS: { key: string; label: string; color: string }[] = [
  { key: 'slate', label: 'Slate', color: '#1e293b' },
  { key: 'cyan', label: 'Cyan', color: '#0e7490' },
  { key: 'emerald', label: 'Emerald', color: '#047857' },
  { key: 'amber', label: 'Amber', color: '#b45309' },
  { key: 'pink', label: 'Pink', color: '#be185d' },
  { key: 'violet', label: 'Violet', color: '#6d28d9' },
]

const ACCENT_KEY = 'dg_accent'
const SURFACE_KEY = 'dg_surface'
const SCANLINES_KEY = 'dg_scanlines'
const AVATAR_KEY = 'dg_avatar'
const AVATAR_COLOR_KEY = 'dg_avatar_color'
const TARGET_KEY = 'dg_daily_target'
const REDUCE_MOTION_KEY = 'dg_reduce_motion'
const START_VIEW_KEY = 'dg_start_view'
const CONFIRM_REMOVE_KEY = 'dg_confirm_remove'
const RANDOM_REMINDERS_KEY = 'dg_random_reminders'

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
  }
}

function remove(key: string) {
  try {
    localStorage.removeItem(key)
  } catch {
  }
}

export function getAccent(): Accent {
  const v = read(ACCENT_KEY)
  return ACCENTS.some((a) => a.key === v) ? (v as Accent) : 'cyan'
}

export function applyAccent() {
  const accent = ACCENTS.find((a) => a.key === getAccent()) ?? ACCENTS[0]
  const root = document.documentElement
  root.style.setProperty('--arcade-cyan', accent.color)
  root.style.setProperty('--arcade-border-hot', accent.color)
  root.style.setProperty('--arcade-indigo', accent.color)
  syncTitleBar()
}

function syncTitleBar() {
  if (typeof window === 'undefined' || !window.desktop?.setTitleBar) return
  const styles = getComputedStyle(document.documentElement)
  const color = styles.getPropertyValue('--arcade-panel').trim() || '#0e1526'
  const symbolColor = styles.getPropertyValue('--arcade-cyan').trim() || '#22d3ee'
  window.desktop.setTitleBar({ color, symbolColor })
}

export function setAccent(a: Accent) {
  write(ACCENT_KEY, a)
  applyAccent()
}

export function getSurface(): Surface {
  const v = read(SURFACE_KEY)
  return SURFACES.some((s) => s.key === v) ? (v as Surface) : 'noir'
}

export function applySurface() {
  const surface = SURFACES.find((s) => s.key === getSurface()) ?? SURFACES[0]
  const root = document.documentElement
  root.style.setProperty('--arcade-bg', surface.vars.bg)
  root.style.setProperty('--arcade-panel', surface.vars.panel)
  root.style.setProperty('--arcade-panel-2', surface.vars.panel2)
  root.style.setProperty('--arcade-border', surface.vars.border)
  root.style.setProperty('--arcade-border-hot', surface.vars.borderHot)
  syncTitleBar()
}

export function setSurface(s: Surface) {
  write(SURFACE_KEY, s)
  applySurface()
  applyAccent()
}

export function getScanlines(): boolean {
  return read(SCANLINES_KEY) !== 'off'
}

export function applyScanlines() {
  document.documentElement.classList.toggle('no-scanlines', !getScanlines())
}

export function setScanlines(on: boolean) {
  write(SCANLINES_KEY, on ? 'on' : 'off')
  applyScanlines()
}

export function applyTheme() {
  applySurface()
  applyAccent()
  applyScanlines()
  applyReduceMotion()
}

export function getAvatar(): string | null {
  const v = read(AVATAR_KEY)
  return v && AVATARS.includes(v) ? v : null
}

export function setAvatar(v: string | null) {
  if (v) write(AVATAR_KEY, v)
  else remove(AVATAR_KEY)
}

export function getAvatarColorKey(): string {
  const v = read(AVATAR_COLOR_KEY)
  return AVATAR_COLORS.some((c) => c.key === v) ? (v as string) : 'slate'
}

export function avatarColorHex(key: string): string {
  return AVATAR_COLORS.find((c) => c.key === key)?.color ?? AVATAR_COLORS[0].color
}

export function setAvatarColor(key: string) {
  if (AVATAR_COLORS.some((c) => c.key === key)) write(AVATAR_COLOR_KEY, key)
}

export function getDailyTarget(): number {
  const n = parseInt(read(TARGET_KEY) ?? '', 10)
  return Number.isFinite(n) && n >= 1 && n <= 20 ? n : 5
}

export function setDailyTarget(n: number) {
  write(TARGET_KEY, String(Math.max(1, Math.min(20, Math.round(n)))))
}

export function getReduceMotion(): boolean {
  return read(REDUCE_MOTION_KEY) === '1'
}

export function applyReduceMotion() {
  document.documentElement.classList.toggle('reduce-motion', getReduceMotion())
}

export function setReduceMotion(on: boolean) {
  write(REDUCE_MOTION_KEY, on ? '1' : '0')
  applyReduceMotion()
}

export type StartView = 'today' | 'dashboard'

export function getStartView(): StartView {
  return read(START_VIEW_KEY) === 'dashboard' ? 'dashboard' : 'today'
}

export function setStartView(v: StartView) {
  write(START_VIEW_KEY, v)
}

export function getConfirmRemove(): boolean {
  return read(CONFIRM_REMOVE_KEY) !== '0'
}

export function setConfirmRemove(on: boolean) {
  write(CONFIRM_REMOVE_KEY, on ? '1' : '0')
}

export function getRandomReminders(): boolean {
  return read(RANDOM_REMINDERS_KEY) === '1'
}

export function setRandomReminders(on: boolean) {
  write(RANDOM_REMINDERS_KEY, on ? '1' : '0')
}
