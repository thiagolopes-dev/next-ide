import { create } from 'zustand'
import type { AuthStatus, Outcome } from '@shared/agent'

const DAY_MS = 24 * 60 * 60 * 1000
/** Start warning this long before the subscription login hits its hard limit. */
export const EXPIRY_WARNING_MS = 3 * DAY_MS
/** A login this recent is trusted: other panels just reconnect instead of opening the browser again. */
export const FRESH_LOGIN_MS = 10 * 60 * 1000

/** Sidebar warning for the agents' Claude login; null when there is nothing to warn about. */
export function authWarning(status: AuthStatus | null, now: number): string | null {
  if (!status) return null
  if (!status.loggedIn) return 'Claude sem login'
  if (status.expiresAt === undefined) return null
  const left = status.expiresAt - now
  if (left <= 0) return 'Login do Claude expirou'
  if (left > EXPIRY_WARNING_MS) return null
  const days = Math.floor(left / DAY_MS)
  if (days >= 1) return `Login do Claude expira em ${days} ${days === 1 ? 'dia' : 'dias'}`
  return `Login do Claude expira em ${Math.max(1, Math.floor(left / (60 * 60 * 1000)))} h`
}

type AuthState = {
  status: AuthStatus | null
  loggingIn: boolean
  /** Epoch ms of the last login this app completed (0 = none). */
  lastLoginAt: number
  refresh(): Promise<void>
  login(): Promise<Outcome<null>>
}

export const useAuth = create<AuthState>()((set, get) => ({
  status: null,
  loggingIn: false,
  lastLoginAt: 0,
  refresh: async () => {
    try {
      set({ status: await window.api.invoke('auth:status') })
    } catch {
      // Unknown is better than a false "sem login" banner.
    }
  },
  login: async () => {
    set({ loggingIn: true })
    try {
      const r = await window.api.invoke('auth:login')
      if (r.ok) set({ lastLoginAt: Date.now() })
      return r
    } catch (err) {
      return { ok: false, message: err instanceof Error ? err.message : String(err) }
    } finally {
      set({ loggingIn: false })
      void get().refresh()
    }
  },
}))

/** Checks the login now and then every hour (the expiry warning is measured in days). */
export function watchAuth(): () => void {
  void useAuth.getState().refresh()
  const timer = setInterval(() => void useAuth.getState().refresh(), 60 * 60 * 1000)
  return () => clearInterval(timer)
}
