import { useState } from 'react'
import { authWarning, useAuth } from '../stores/authStore'

/** Sidebar strip shown when the agents' Claude login is missing or about to expire. */
export function LoginBanner() {
  const status = useAuth((s) => s.status)
  const loggingIn = useAuth((s) => s.loggingIn)
  const [error, setError] = useState<string | null>(null)
  const warning = authWarning(status, Date.now())
  if (!warning) return null

  const login = () => {
    setError(null)
    void useAuth
      .getState()
      .login()
      .then((r) => {
        if (!r.ok) setError(r.message)
      })
  }

  return (
    <div data-testid="login-banner" role="status" className="mx-2 mb-1.5 rounded-lg bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-200 ring-1 ring-amber-500/25">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate">{warning}</span>
        <button
          type="button"
          onClick={login}
          disabled={loggingIn}
          className="shrink-0 rounded-md bg-amber-500/20 px-2 py-0.5 text-amber-100 hover:bg-amber-500/30 disabled:opacity-60"
        >
          {loggingIn ? 'Aguardando navegador…' : 'Entrar'}
        </button>
      </div>
      {error && <div className="mt-1 text-red-300">{error}</div>}
    </div>
  )
}
