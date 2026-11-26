import type { Profile } from './types'

export const MAX_SHIELDS = 3

export function shieldsFor(profile: Pick<Profile, 'shields'>): number {
  const n = Number(profile.shields)
  return Number.isFinite(n) ? Math.max(0, Math.min(MAX_SHIELDS, n)) : 0
}
