import { todayISO } from './dates'

export type ShareCardData = {
  name: string
  level: number
  rank: string
  streak: number
  xp: number
  avatar: string | null
  avatarColor: string
  badges: number
  badgesTotal: number
  season?: string
}

async function buildShareCard(d: ShareCardData): Promise<Blob | null> {
  const w = 640
  const h = 360
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  try {
    await document.fonts.load('16px "Press Start 2P"')
  } catch {
  }
  const pixel = (size: number) => `${size}px "Press Start 2P", ui-monospace, monospace`

  ctx.fillStyle = '#070b16'
  ctx.fillRect(0, 0, w, h)

  ctx.strokeStyle = 'rgba(99,102,241,0.14)'
  ctx.lineWidth = 1
  for (let x = 0; x < w; x += 32) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, h)
    ctx.stroke()
  }
  for (let y = 0; y < h; y += 32) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(w, y)
    ctx.stroke()
  }

  ctx.fillStyle = '#0e1526'
  ctx.fillRect(28, 28, w - 56, h - 56)
  ctx.strokeStyle = '#22d3ee'
  ctx.lineWidth = 4
  ctx.strokeRect(28, 28, w - 56, h - 56)
  ctx.fillStyle = 'rgba(0,0,0,0.16)'
  for (let y = 32; y < h - 28; y += 3) ctx.fillRect(30, y, w - 60, 1)

  ctx.fillStyle = '#fbbf24'
  ctx.font = pixel(18)
  ctx.fillText('DAILYGAME', 56, 80)
  ctx.fillStyle = '#94a3b8'
  ctx.font = pixel(11)
  ctx.fillText(d.season ? `PLAYER CARD · ${d.season}` : 'PLAYER CARD', 56, 106)

  ctx.fillStyle = d.avatarColor
  ctx.fillRect(56, 128, 96, 96)
  ctx.strokeStyle = '#22d3ee'
  ctx.lineWidth = 3
  ctx.strokeRect(56, 128, 96, 96)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  if (d.avatar) {
    ctx.font = '48px serif'
    ctx.fillStyle = '#fff'
    ctx.fillText(d.avatar, 104, 178)
  } else {
    ctx.font = pixel(28)
    ctx.fillStyle = '#22d3ee'
    ctx.fillText(d.name.slice(0, 2).toUpperCase(), 104, 178)
  }
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'

  ctx.fillStyle = '#fff'
  ctx.font = pixel(15)
  ctx.fillText(d.name.toUpperCase().slice(0, 14), 176, 154)
  ctx.fillStyle = '#fbbf24'
  ctx.font = pixel(11)
  ctx.fillText(`${d.rank} · LV ${d.level}`, 176, 180)

  const stats: [string, string][] = [
    ['XP', String(d.xp)],
    ['STREAK', String(d.streak)],
    ['BADGES', `${d.badges}/${d.badgesTotal}`],
  ]
  stats.forEach(([label, value], i) => {
    const x = 176 + i * 128
    ctx.fillStyle = '#94a3b8'
    ctx.font = pixel(9)
    ctx.fillText(label, x, 212)
    ctx.fillStyle = '#e6edfb'
    ctx.font = pixel(14)
    ctx.fillText(value, x, 238)
  })

  ctx.fillStyle = '#64748b'
  ctx.font = pixel(9)
  ctx.fillText('KEEP GRINDING', 56, 312)
  ctx.fillStyle = '#22d3ee'
  ctx.fillText(todayISO(), w - 176, 312)

  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
}

export async function downloadShareCard(d: ShareCardData) {
  const blob = await buildShareCard(d)
  if (!blob) return
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `dailygame-card-${todayISO()}.png`
  a.click()
  URL.revokeObjectURL(url)
}

export type ShareOutcome = 'shared' | 'downloaded' | 'cancelled'

export async function sharePlayerCard(
  d: ShareCardData,
  opts: { url?: string; text?: string } = {},
): Promise<ShareOutcome> {
  const blob = await buildShareCard(d)
  const text = opts.text ?? `Level ${d.level} · ${d.streak}-day streak on dailygame`
  const file = blob ? new File([blob], 'dailygame-card.png', { type: 'image/png' }) : null

  if (file && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text, url: opts.url })
      return 'shared'
    } catch {
      return 'cancelled'
    }
  }
  if (typeof navigator.share === 'function' && opts.url) {
    try {
      await navigator.share({ title: 'dailygame', text, url: opts.url })
      return 'shared'
    } catch {
      return 'cancelled'
    }
  }
  if (blob) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `dailygame-card-${todayISO()}.png`
    a.click()
    URL.revokeObjectURL(url)
    return 'downloaded'
  }
  return 'cancelled'
}
