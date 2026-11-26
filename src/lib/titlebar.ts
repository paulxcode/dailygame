export function mountTitleBar() {
  if (typeof window === 'undefined' || !window.desktop) return
  if (window.desktop.platform !== 'win32') return
  if (document.querySelector('.titlebar')) return

  document.documentElement.classList.add('desktop-frame')

  const bar = document.createElement('div')
  bar.className = 'titlebar'
  bar.setAttribute('aria-hidden', 'true')

  const label = document.createElement('span')
  label.className = 'pixel titlebar-label'
  label.textContent = 'DAILYGAME'
  bar.appendChild(label)

  document.body.prepend(bar)
}
