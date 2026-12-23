import { describe, expect, it } from 'vitest'
import { initialChat, type ChatState } from '@renderer/agent/chatReducer'
import { isNewerVersion, restartBlocker } from '@renderer/agent/cliUpdate'

const chat = (over: Partial<ChatState> = {}): ChatState => ({ ...initialChat, ...over })
const task = { id: 't1', description: 'npm test', status: 'running' as const, background: true }

describe('isNewerVersion', () => {
  it('compares each part as a number', () => {
    expect(isNewerVersion('2.1.357', '2.1.352')).toBe(true)
    expect(isNewerVersion('2.1.100', '2.1.99')).toBe(true)
    expect(isNewerVersion('2.2.0', '2.1.357')).toBe(true)
    expect(isNewerVersion('2.1.352', '2.1.352')).toBe(false)
    expect(isNewerVersion('2.1.351', '2.1.352')).toBe(false)
  })

  it('is false while either version is unknown or unreadable', () => {
    expect(isNewerVersion(null, '2.1.352')).toBe(false)
    expect(isNewerVersion('2.1.357', undefined)).toBe(false)
    expect(isNewerVersion('2.1.357', 'dev')).toBe(false)
  })
})

describe('restartBlocker', () => {
  it('lets an idle chat restart', () => {
    expect(restartBlocker(chat())).toBeNull()
  })

  it('waits for the running turn and for a pending permission', () => {
    expect(restartBlocker(chat({ state: 'running' }))).toBe('Espere o agente terminar para reiniciar o chat.')
    expect(restartBlocker(chat({ state: 'awaiting_permission' }))).toBe('Espere o agente terminar para reiniciar o chat.')
  })

  it('protects background tasks, which die with the process', () => {
    expect(restartBlocker(chat({ tasks: [task] }))).toBe('Há tarefas em segundo plano neste chat: reiniciar agora as interromperia.')
  })

  it('ignores finished tasks and ambient watchers', () => {
    expect(restartBlocker(chat({ tasks: [{ ...task, status: 'completed' }, { ...task, id: 't2', ambient: true }] }))).toBeNull()
  })
})
