import type { TaskSize } from './leveling'

export type GoalTag =
  | 'job'
  | 'student'
  | 'learning'
  | 'study'
  | 'fitness'
  | 'food'
  | 'selfcare'
  | 'mindfulness'
  | 'finance'
  | 'social'
  | 'creative'
  | 'home'
  | 'service'
  | 'general'

export const GOALS: { tag: GoalTag; label: string; blurb: string }[] = [
  { tag: 'job', label: 'Get a job', blurb: 'Turn the hunt into a scoreboard. Rejections are XP you did not ask for.' },
  { tag: 'student', label: 'Student life', blurb: 'Deadlines, emails, and the group project nobody else will start. You start it.' },
  { tag: 'learning', label: 'Learning', blurb: 'Feed the brain worms. They are the useful kind.' },
  { tag: 'study', label: 'Studying', blurb: 'Deep work is a boss fight. Break it into rounds and win each round.' },
  { tag: 'fitness', label: 'Fitness', blurb: 'Your body keeps the receipts. Make them good ones.' },
  { tag: 'food', label: 'Food', blurb: 'Cook more than you order. Your wallet and your future self both win.' },
  { tag: 'selfcare', label: 'Girl stuff', blurb: 'Skin, hair, cycle, energy. Small rituals that make you feel like you again.' },
  { tag: 'mindfulness', label: 'Mindfulness', blurb: 'Slow down long enough to notice you are alive.' },
  { tag: 'finance', label: 'Finance', blurb: 'Money is boring until it is not. Get ahead of it.' },
  { tag: 'social', label: 'Social', blurb: 'Other humans are a side quest worth doing.' },
  { tag: 'creative', label: 'Creative', blurb: 'Make the thing nobody asked for. It is for you.' },
  { tag: 'home', label: 'Home', blurb: 'A tidy room is a quiet flex.' },
  { tag: 'service', label: 'Kindness', blurb: 'Go be somebody else’s good news today.' },
  { tag: 'general', label: 'General', blurb: 'The small stuff is the whole game, honestly.' },
]

export function goalLabel(tag: string): string {
  return GOALS.find((g) => g.tag === tag)?.label ?? tag
}

export type TaskKind = 'recurring' | 'oneoff'

export interface Profile {
  id: string
  display_name: string | null
  goals: GoalTag[]
  onboarded: boolean
  xp_total: number
  current_streak: number
  longest_streak: number
  last_completed_date: string | null
  reminder_time: string | null
  reminder_enabled: boolean
  terms_accepted_at: string | null
  timezone: string | null
  shields: number
  shield_week: string | null
  created_at: string
}

export interface Task {
  id: string
  user_id: string
  title: string
  size: TaskSize
  xp: number
  kind: TaskKind
  goal_tag: GoalTag | null
  due_date: string | null
  active: boolean
  completed_at: string | null
  description?: string | null
  created_at: string
}

export interface LibraryTask {
  id: string
  goal_tag: GoalTag
  title: string
  size: TaskSize
  xp: number
  description?: string | null
  created_by?: string | null
  votes?: number
  shared?: boolean
}

export interface Completion {
  id: string
  user_id: string
  task_id: string
  completed_on: string
  xp_awarded: number
}
