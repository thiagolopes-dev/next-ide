import { create } from 'zustand'

const CHECK_MS = 5 * 60 * 1000

type CliVersionState = {
  /** Version of the `claude` installed on this machine; null while unknown. */
  installed: string | null
  refresh(): Promise<void>
}

export const useCliVersion = create<CliVersionState>()((set) => ({
  installed: null,
  refresh: async () => {
    try {
      set({ installed: await window.api.invoke('agent:cliVersion') })
    } catch {
      // Unknown just means no update notice.
    }
  },
}))

/** The CLI updates itself in the background: look now, every few minutes, and when the user comes back to the window. */
export function watchCliVersion(): () => void {
  const check = () => void useCliVersion.getState().refresh()
  check()
  const timer = setInterval(check, CHECK_MS)
  window.addEventListener('focus', check)
  return () => {
    clearInterval(timer)
    window.removeEventListener('focus', check)
  }
}
