import type { ChatItem, ToolItem } from './chatReducer'

/**
 * Claude Desktop style: a run of tool calls collapses into one line ("Leu 3 arquivos, executou 2 comandos"),
 * opened on click. Tools whose content the user needs to see stay out of runs and render on their own.
 */
const STANDALONE = new Set(['Task', 'Agent', 'TodoWrite', 'ExitPlanMode', 'AskUserQuestion'])

export const isGroupableTool = (name: string): boolean => !STANDALONE.has(name)

export type ThinkingItem = Extract<ChatItem, { type: 'thinking' }>
export type GroupMember = ToolItem | ThinkingItem
export type ChatRow = { kind: 'item'; item: ChatItem } | { kind: 'tools'; key: string; items: GroupMember[] }

/** Splits the chat into single items and runs of consecutive tool calls (thinking between them joins the run). */
export function groupChatRows(items: ChatItem[], keyOf: (item: ChatItem) => string): ChatRow[] {
  const rows: ChatRow[] = []
  let run: GroupMember[] = []
  const flush = () => {
    if (run.some((m) => m.type === 'tool')) {
      const first = run[0]
      if (first) rows.push({ kind: 'tools', key: `group:${keyOf(first)}`, items: run })
    } else {
      for (const item of run) rows.push({ kind: 'item', item })
    }
    run = []
  }
  for (const item of items) {
    if ((item.type === 'tool' && isGroupableTool(item.name)) || item.type === 'thinking') run.push(item)
    else {
      flush()
      rows.push({ kind: 'item', item })
    }
  }
  flush()
  return rows
}

type Kind = 'bash' | 'read' | 'edit' | 'write' | 'search' | 'web' | 'other'

const KIND_OF: Record<string, Kind> = {
  Bash: 'bash',
  BashOutput: 'bash',
  Read: 'read',
  NotebookRead: 'read',
  Edit: 'edit',
  MultiEdit: 'edit',
  NotebookEdit: 'edit',
  Write: 'write',
  Grep: 'search',
  Glob: 'search',
  LS: 'search',
  WebFetch: 'web',
  WebSearch: 'web',
}

const DONE: Record<Kind, [verb: string, one: string, many: string]> = {
  bash: ['executou', 'comando', 'comandos'],
  read: ['leu', 'arquivo', 'arquivos'],
  edit: ['editou', 'arquivo', 'arquivos'],
  write: ['criou', 'arquivo', 'arquivos'],
  search: ['fez', 'busca', 'buscas'],
  web: ['consultou', 'página web', 'páginas web'],
  other: ['usou', 'ferramenta', 'ferramentas'],
}

const RUNNING: Record<Kind, string> = {
  bash: 'Executando',
  read: 'Lendo',
  edit: 'Editando',
  write: 'Criando',
  search: 'Buscando',
  web: 'Consultando',
  other: 'Usando',
}

const kindOf = (name: string): Kind => KIND_OF[name] ?? 'other'
const capitalize = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)

/** Short target of a tool call: the command, the file name, the pattern or the URL. */
export function toolTarget(tool: ToolItem): string {
  const rec = typeof tool.input === 'object' && tool.input !== null ? (tool.input as Record<string, unknown>) : {}
  const value = rec.command ?? rec.file_path ?? rec.notebook_path ?? rec.pattern ?? rec.url ?? rec.query ?? rec.path ?? rec.description
  if (typeof value !== 'string') return ''
  if (typeof rec.command !== 'string' && (rec.file_path ?? rec.notebook_path) === value) return value.split('/').pop() ?? value
  return value.split('\n')[0] ?? ''
}

export type GroupSummary = { label: string; running: string | null; failures: number; total: number }

export function summarizeTools(members: GroupMember[]): GroupSummary {
  const tools = members.filter((m): m is ToolItem => m.type === 'tool')
  const done = tools.filter((t) => t.output !== undefined)
  const counts = new Map<Kind, number>()
  for (const t of done) counts.set(kindOf(t.name), (counts.get(kindOf(t.name)) ?? 0) + 1)
  const parts = [...counts].map(([kind, n]) => {
    const [verb, one, many] = DONE[kind]
    return `${verb} ${n} ${n === 1 ? one : many}`
  })
  const failures = done.filter((t) => t.isError).length
  const label = parts.length ? capitalize(parts.join(', ')) + (failures ? ` (${failures} ${failures === 1 ? 'falha' : 'falhas'})` : '') : ''
  const current = [...tools].reverse().find((t) => t.output === undefined)
  let running: string | null = null
  if (current) {
    const kind = kindOf(current.name)
    const target = toolTarget(current)
    running = `${RUNNING[kind]}${kind === 'other' ? ` ${current.name}` : ''}${target ? ` ${target}` : ''}…`
  }
  return { label, running, failures, total: tools.length }
}
