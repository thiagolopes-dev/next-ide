import { describe, expect, it, vi } from 'vitest'
import { initialChat, type ChatState } from '@renderer/agent/chatReducer'
import { relogin, type ReloginDeps } from '@renderer/agent/relogin'
import type { AgentPanelParams } from '@shared/models'

const user = (id: string, text: string) => ({ type: 'user' as const, id, text, images: [] })
const failedChat = (users: number): ChatState => ({
  ...initialChat,
  state: 'exited',
  sessionId: 's1',
  items: [
    ...Array.from({ length: users }, (_, i) => user(`u${i}`, `prompt ${i}`)),
    { type: 'error', id: 'err-0', message: 'Failed to authenticate', action: 'login' },
  ],
})

function makeDeps(chat: ChatState, overrides: Partial<ReloginDeps> = {}) {
  const calls: string[] = []
  const deps: ReloginDeps = {
    invoke: vi.fn(async (channel: string) => {
      calls.push(channel)
    }) as unknown as ReloginDeps['invoke'],
    login: vi.fn(async () => ({ ok: true as const, value: null })),
    freshLogin: () => false,
    getChat: () => chat,
    currentParams: () => ({ type: 'agent', projectPath: '/p', model: 'opus' }),
    replaceParams: vi.fn(),
    apply: vi.fn(),
    setSessionState: vi.fn(),
    notify: vi.fn(),
    send: vi.fn(),
    ...overrides,
  }
  return { deps, calls }
}

const fallback: AgentPanelParams = { type: 'agent', projectPath: '/p' }

describe('relogin', () => {
  it('logs in, resumes the same session and resends the failed prompt', async () => {
    const { deps, calls } = makeDeps(failedChat(2))
    await expect(relogin('p1', fallback, deps)).resolves.toBe(true)
    expect(deps.login).toHaveBeenCalledTimes(1)
    expect(calls).toEqual(['agent:close', 'agent:create'])
    expect(deps.replaceParams).toHaveBeenCalledWith('p1', { type: 'agent', projectPath: '/p', model: 'opus', sessionId: 's1' })
    expect(deps.apply).toHaveBeenCalledWith('p1', { kind: 'status', state: 'idle' })
    expect(deps.setSessionState).toHaveBeenCalledWith('p1', 'idle')
    expect(deps.send).toHaveBeenCalledWith('prompt 1', [])
    expect(deps.notify).toHaveBeenLastCalledWith(null)
  })

  it('starts a fresh session when the failed prompt was the first one', async () => {
    const { deps, calls } = makeDeps(failedChat(1))
    await relogin('p1', fallback, deps)
    expect(calls).toEqual(['agent:close', 'agent:create', 'agent:start'])
    expect(deps.replaceParams).toHaveBeenCalledWith('p1', { type: 'agent', projectPath: '/p', model: 'opus' })
    expect(deps.send).toHaveBeenCalledWith('prompt 0', [])
  })

  it('skips the browser right after another panel logged in', async () => {
    const { deps } = makeDeps(failedChat(2), { freshLogin: () => true })
    await relogin('p1', fallback, deps)
    expect(deps.login).not.toHaveBeenCalled()
    expect(deps.send).toHaveBeenCalled()
  })

  it('stops and reports when the login fails', async () => {
    const { deps, calls } = makeDeps(failedChat(2), { login: async () => ({ ok: false, message: 'negado' }) })
    await expect(relogin('p1', fallback, deps)).resolves.toBe(false)
    expect(calls).toEqual([])
    expect(deps.send).not.toHaveBeenCalled()
    expect(deps.notify).toHaveBeenLastCalledWith('Não foi possível entrar: negado')
  })

  it('reports a reconnect failure without resending', async () => {
    const invoke = vi.fn(async (channel: string) => {
      if (channel === 'agent:create') throw new Error('sem sdk')
    }) as unknown as ReloginDeps['invoke']
    const { deps } = makeDeps(failedChat(2), { invoke })
    await expect(relogin('p1', fallback, deps)).resolves.toBe(false)
    expect(deps.send).not.toHaveBeenCalled()
    expect(deps.notify).toHaveBeenLastCalledWith('Login feito, mas não foi possível reconectar: sem sdk')
  })
})
