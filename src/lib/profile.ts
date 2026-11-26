import { supabase } from './supabase'
import type { Profile } from './types'

function readAcceptedAt(): string | null {
  try {
    return localStorage.getItem('dg_terms_accepted_at')
  } catch {
    return null
  }
}

function clearAcceptedAt() {
  try {
    localStorage.removeItem('dg_terms_accepted_at')
  } catch {
  }
}

export async function ensureProfile(userId: string, email: string | undefined): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle()
  if (error) throw error
  if (data) return data as Profile

  const { data: created, error: insertError } = await supabase
    .from('profiles')
    .insert({
      id: userId,
      display_name: email ? email.split('@')[0] : null,
      terms_accepted_at: readAcceptedAt(),
    })
    .select('*')
    .single()

  if (insertError) {
    if (insertError.code === '23505') {
      const { data: again, error: againError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single()
      if (againError) throw againError
      clearAcceptedAt()
      return again as Profile
    }
    throw insertError
  }
  clearAcceptedAt()
  return created as Profile
}
