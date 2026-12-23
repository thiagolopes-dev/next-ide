import type { ChatState } from './chatReducer'

const parts = (version: string): number[] | null => {
  const match = /^(\d+)\.(\d+)\.(\d+)/.exec(version)
  return match ? match.slice(1).map(Number) : null
}

/** True when the installed Claude Code is newer than the one a chat runs on; unknown versions never are. */
export function isNewerVersion(installed: string | null | undefined, running: string | null | undefined): boolean {
  const a = installed ? parts(installed) : null
  const b = running ? parts(running) : null
  if (!a || !b) return false
  const i = a.findIndex((n, at) => n !== b[at])
  return i >= 0 && a[i]! > b[i]!
}

/** Why restarting the chat's process now would lose work; null when it is safe. */
export function restartBlocker(chat: Pick<ChatState, 'state' | 'tasks'>): string | null {
  if (chat.state === 'running' || chat.state === 'awaiting_permission') return 'Espere o agente terminar para reiniciar o chat.'
  if (chat.tasks.some((t) => t.status === 'running' && !t.ambient)) {
    return 'Há tarefas em segundo plano neste chat: reiniciar agora as interromperia.'
  }
  return null
}
