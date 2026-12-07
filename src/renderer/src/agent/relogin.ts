import type { AgentEvent, ImageAttachment, Outcome } from '@shared/agent'
import type { AgentPanelParams, SessionState } from '@shared/models'
import type { ChatState } from './chatReducer'

export type ReloginDeps = {
  invoke: typeof window.api.invoke
  /** Shared login (one browser round trip for every panel). */
  login(): Promise<Outcome<null>>
  /** True when a login finished moments ago: reconnect without opening the browser again. */
  freshLogin(): boolean
  getChat(panelId: string): ChatState
  currentParams(panelId: string): AgentPanelParams | undefined
  replaceParams(panelId: string, params: AgentPanelParams): void
  apply(panelId: string, event: AgentEvent): void
  /** Mirrors the panel's state into the sessions list (close() reported `exited`). */
  setSessionState(panelId: string, state: SessionState): void
  notify(text: string | null): void
  send(text: string, images: ImageAttachment[]): void
}

const errorText = (err: unknown): string => (err instanceof Error ? err.message : String(err))

/**
 * Signs in again after the CLI refused its login, then restarts the panel's CLI process on the same
 * session (keeping the chat on screen) and resends the prompt that failed.
 */
export async function relogin(panelId: string, fallback: AgentPanelParams, deps: ReloginDeps): Promise<boolean> {
  if (!deps.freshLogin()) {
    deps.notify('Conclua o login no navegador que abriu…')
    const r = await deps.login()
    if (!r.ok) {
      deps.notify(`Não foi possível entrar: ${r.message}`)
      return false
    }
  }
  deps.notify('Login feito. Reconectando…')
  try {
    const chat = deps.getChat(panelId)
    const users = chat.items.filter((it) => it.type === 'user')
    const last = users.at(-1)
    const current = deps.currentParams(panelId) ?? fallback
    const { sessionId: _old, ...rest } = current
    const sessionId = chat.sessionId ?? current.sessionId
    // Resume only when earlier turns exist; a failed first prompt may have left no transcript to resume.
    const next: AgentPanelParams = sessionId && users.length > 1 ? { ...rest, sessionId } : rest
    await deps.invoke('agent:close', panelId)
    deps.replaceParams(panelId, next)
    await deps.invoke('agent:create', panelId, next)
    if (!next.sessionId) await deps.invoke('agent:start', panelId)
    deps.apply(panelId, { kind: 'status', state: 'idle' })
    deps.setSessionState(panelId, 'idle')
    deps.notify(null)
    if (last?.type === 'user') deps.send(last.text, last.images)
    return true
  } catch (err) {
    deps.notify(`Login feito, mas não foi possível reconectar: ${errorText(err)}`)
    return false
  }
}
