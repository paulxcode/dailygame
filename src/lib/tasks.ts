import type { Task } from './types'

type DueFields = Pick<Task, 'kind' | 'due_date' | 'completed_at'>

export function tasksDueToday<T extends DueFields>(tasks: T[], today: string): T[] {
  return tasks.filter((t) =>
    t.kind === 'recurring'
      ? true
      : t.due_date !== null &&
        t.due_date <= today &&
        (!t.completed_at || t.completed_at.slice(0, 10) === today),
  )
}
