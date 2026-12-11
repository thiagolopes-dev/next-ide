import type { TaskNote } from '@shared/agent'

const TITLES: Record<TaskNote['kind'], Record<TaskNote['status'], string>> = {
  agent: { completed: 'Agente concluiu', failed: 'Agente falhou', stopped: 'Agente parado' },
  command: { completed: 'Comando concluiu', failed: 'Comando falhou', stopped: 'Comando parado' },
  task: { completed: 'Tarefa concluída', failed: 'Tarefa falhou', stopped: 'Tarefa parada' },
}

export const noteTitle = (note: TaskNote): string => TITLES[note.kind][note.status]

const oneDecimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })

/** 8571 → "8,6s", 125000 → "2min 5s". */
export function formatDuration(ms: number): string {
  if (ms < 60_000) return `${oneDecimal.format(ms / 1000)}s`
  const total = Math.round(ms / 1000)
  const min = Math.floor(total / 60)
  const sec = total % 60
  return sec ? `${min}min ${sec}s` : `${min}min`
}

/** 950 → "950 tokens", 72602 → "72,6k tokens", 1_250_000 → "1,3M tokens". */
export function formatTokens(n: number): string {
  if (n < 1000) return `${n} tokens`
  if (n < 1_000_000) return `${oneDecimal.format(n / 1000)}k tokens`
  return `${oneDecimal.format(n / 1_000_000)}M tokens`
}

/** The short facts after the title: how long it ran and what it spent. */
export function noteMeta(note: TaskNote): string[] {
  return [
    ...(note.durationMs ? [formatDuration(note.durationMs)] : []),
    ...(note.totalTokens ? [formatTokens(note.totalTokens)] : []),
    ...(note.toolUses ? [`${note.toolUses} ${note.toolUses === 1 ? 'ferramenta' : 'ferramentas'}`] : []),
  ]
}
