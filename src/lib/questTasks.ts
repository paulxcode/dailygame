import type { Task } from './types'
import type { QuestItem } from './dailyQuest'

export type QuestTaskDraft = {
  title: string
  size: QuestItem['size']
  xp: number
  goal_tag: QuestItem['goal_tag']
  kind: 'oneoff'
  due_date: string
  description: string | null
}

export function missingQuestTasks(quest: QuestItem[], tasks: Task[], todayISO: string): QuestItem[] {
  const have = new Set(
    tasks.filter((t) => t.due_date === todayISO).map((t) => normalise(t.title)),
  )
  return quest.filter((q) => !have.has(normalise(q.title)))
}

function normalise(title: string): string {
  return title.trim().toLowerCase()
}

export function questTaskDrafts(
  quest: QuestItem[],
  userId: string,
  todayISO: string,
): (QuestTaskDraft & { user_id: string })[] {
  return quest.map((q) => ({
    user_id: userId,
    title: q.title,
    size: q.size,
    xp: q.xp,
    goal_tag: q.goal_tag,
    kind: 'oneoff' as const,
    due_date: todayISO,
    description: q.description ?? null,
  }))
}
