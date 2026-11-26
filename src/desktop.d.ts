export {}

declare global {
  const __APP_VERSION__: string
  interface Window {
    desktop?: {
      platform: string
      scheduleReminder: (state: {
        enabled: boolean
        time: string | null
        random?: boolean
      }) => void
      reportPending: (count: number, title?: string) => void
      testNotification: () => void
      setTitleBar: (colors: { color: string; symbolColor: string }) => void
      getAutostart: () => Promise<boolean>
      setAutostart: (enabled: boolean) => Promise<boolean>
      onNavigate: (callback: () => void) => () => void
    }
  }
}
