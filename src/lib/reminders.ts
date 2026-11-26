import { getRandomReminders } from './prefs'

export type ReminderState = {
  enabled: boolean
  time: string | null
  random: boolean
}

export function reminderStateFor(profile: {
  reminder_enabled: boolean
  reminder_time: string | null
}): ReminderState {
  return {
    enabled: profile.reminder_enabled,
    time: profile.reminder_time ? profile.reminder_time.slice(0, 5) : null,
    random: getRandomReminders(),
  }
}

export function sendReminderSchedule(profile: {
  reminder_enabled: boolean
  reminder_time: string | null
}): void {
  if (!window.desktop?.scheduleReminder) return
  window.desktop.scheduleReminder(reminderStateFor(profile))
}
