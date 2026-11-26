type IconProps = { className?: string; title?: string }

export function ShieldIcon({ className = 'h-3 w-3', title }: IconProps) {
  return (
    <svg viewBox="0 0 12 12" className={className} fill="currentColor" role={title ? 'img' : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <path d="M5 0h2v1h2v1h2v5h-1v2h-1v1h-1v1h-1v1H5v-1H4v-1H3v-1H2V8H1V3h2V2h2V1zM4 3H3v4h1v2h1v1h2V9h1V7h1V3H8V2H4z" />
    </svg>
  )
}

export function FlameIcon({ className = 'h-3 w-3', title }: IconProps) {
  return (
    <svg viewBox="0 0 12 12" className={className} fill="currentColor" role={title ? 'img' : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <path d="M5 0h2v2h1v2h1v1h1v4h-1v2H8v1H4v-1H3v-2H2V6h1V4h1v2h1V4h1V2h1V0zM5 7H4v2h1v1h2V9h1V7H7v1H5V7z" />
    </svg>
  )
}

export function PinIcon({ className = 'h-3 w-3', title }: IconProps) {
  return (
    <svg viewBox="0 0 12 12" className={className} fill="currentColor" role={title ? 'img' : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <path d="M4 0h4v1h1v3h1v2H8v5H7V6H5v5H4V6H2V4h1V1h1z" />
    </svg>
  )
}

export function TrophyIcon({ className = 'h-3 w-3', title }: IconProps) {
  return (
    <svg viewBox="0 0 12 12" className={className} fill="currentColor" role={title ? 'img' : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <path d="M2 0h8v4h1v1h-1v1H8v1h1v2h1v2H2v-2h1V7h1V6H3V5H2V4H1V3h1V0zm1 1v3h1v1h4V4h1V1H3zm2 6v2h2V7H5z" />
    </svg>
  )
}

export function BoltIcon({ className = 'h-3 w-3', title }: IconProps) {
  return (
    <svg viewBox="0 0 12 12" className={className} fill="currentColor" role={title ? 'img' : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <path d="M7 0v4h4v2H8v2H6v4H4V8H2V6h3V4h2V0z" />
    </svg>
  )
}
