export function todayISO(d = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function shiftISO(days: number, from = new Date()): string {
  const d = new Date(from)
  d.setDate(d.getDate() + days)
  return todayISO(d)
}

export function mondayISO(from = new Date()): string {
  const d = new Date(from)
  const offset = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - offset)
  return todayISO(d)
}
