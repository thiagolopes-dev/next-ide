import type { AgentEvent, ErrorAction, ImageAttachment, PermissionDecision, RemoteControl, StatsEvent, TaskInfo, TaskNote } from '@shared/agent'
import type { EffortLevel, PermissionMode, SessionState } from '@shared/models'

export type TextItem = { type: 'text'; key: string; text: string; final: boolean; parentToolUseId?: string }
export type ToolItem = { type: 'tool'; id: string; name: string; input: unknown; output?: string; isError?: boolean; parentToolUseId?: string }
export type PermissionItem = {
  type: 'permission'
  requestId: string
  toolName: string
  input: unknown
  title?: string
  canAlwaysAllow: boolean
  decision?: PermissionDecision | 'cancelled'
}
export type ChatItem =
  | { type: 'user'; id: string; text: string; images: ImageAttachment[] }
  | TextItem
  | { type: 'thinking'; key: string; text: string }
  | ToolItem
  | PermissionItem
  | { type: 'error'; id: string; message: string; action?: ErrorAction }
  | { type: 'task-note'; note: TaskNote }

export type ChatState = {
  items: ChatItem[]
  state: SessionState
  sessionId?: string
  model?: string
  permissionMode?: PermissionMode
  effort?: EffortLevel | null
  slashCommands: string[]
  /** Claude Code version of the process behind this chat. */
  version?: string
  stats?: StatsEvent
  /** Displayed cost: costBaseUsd + the running total of the current query. */
  totalCostUsd: number
  /** Running total reported by the current query's last result (cumulative within a query). */
  lastQueryCostUsd: number
  /** Final totals of earlier queries of this panel (before a resume/crash/restart reset). */
  costBaseUsd: number
  /** Background tasks tracked during this session. */
  tasks: TaskInfo[]
  /** Extra folders the agent can access, beyond the project (/add-dir). */
  dirs: string[]
  /** Remote Control (claude.ai/code) for this session; null/absent = off. */
  remote?: RemoteControl | null
  /** Predicted next prompt, shown in an empty composer until the next prompt is sent. */
  suggestion?: string
}

export const initialChat: ChatState = { items: [], state: 'idle', slashCommands: [], totalCostUsd: 0, lastQueryCostUsd: 0, costBaseUsd: 0, tasks: [], dirs: [] }

const push = (s: ChatState, item: ChatItem): ChatState => ({ ...s, items: [...s.items, item] })
const replaceAt = (s: ChatState, index: number, item: ChatItem): ChatState => {
  const items = [...s.items]
  items[index] = item
  return { ...s, items }
}
/**
 * Claude Code's wording when `--resume` points at a transcript that is gone
 * ("No conversation found with session ID: …" / "No conversation found to continue").
 */
export const isMissingConversationError = (message: string): boolean => /no conversation found/i.test(message)

/**
 * Claude Code's wording when its login can't be used ("Failed to authenticate: this login reached its
 * time limit…", "OAuth token has expired…", "Not logged in · Please run /login").
 */
export const isAuthError = (message: string): boolean =>
  /failed to authenticate|please run \/login|claude auth login|oauth token (has expired|revoked)|not logged in/i.test(message)

const inferAction = (message: string): ErrorAction | undefined =>
  isMissingConversationError(message) ? 'new-session' : isAuthError(message) ? 'login' : undefined

const withoutSuggestion = (s: ChatState): ChatState => {
  if (s.suggestion === undefined) return s
  const { suggestion: _drop, ...rest } = s
  return rest
}

/** Searches from the end: updates almost always target the newest items of a long chat. */
const lastIndexWhere = (s: ChatState, match: (item: ChatItem) => boolean): number => {
  for (let i = s.items.length - 1; i >= 0; i--) if (match(s.items[i]!)) return i
  return -1
}

/** Adds the note, or updates the one already there for that task (task-done can arrive twice). */
const upsertNote = (s: ChatState, note: TaskNote): ChatState => {
  const i = lastIndexWhere(s, (it) => it.type === 'task-note' && it.note.taskId === note.taskId)
  if (i < 0) return push(s, { type: 'task-note', note })
  const prev = (s.items[i] as { note: TaskNote }).note
  return replaceAt(s, i, { type: 'task-note', note: { ...prev, ...note } })
}

const noteKind = (t: TaskInfo): TaskNote['kind'] =>
  t.taskType === 'local_bash' ? 'command' : t.taskType === 'local_agent' || t.subagentType ? 'agent' : 'task'

/** The chat line for a background task that just finished (foreground ones already have their card). */
function noteFor(t: TaskInfo, status: TaskNote['status'], summary: string): TaskNote {
  const text = summary || t.summary
  return {
    taskId: t.id,
    kind: noteKind(t),
    description: t.description,
    status,
    ...(text ? { summary: text } : {}),
    ...(t.totalTokens ? { totalTokens: t.totalTokens } : {}),
    ...(t.toolUses !== undefined ? { toolUses: t.toolUses } : {}),
    ...(t.durationMs ? { durationMs: t.durationMs } : {}),
  }
}

export function reduceChat(s: ChatState, e: AgentEvent): ChatState {
  switch (e.kind) {
    case 'status':
      return e.state === 'exited' || e.state === 'error' ? { ...withoutSuggestion(s), state: e.state, tasks: [] } : { ...s, state: e.state }
    case 'query-start':
      // A new query (resume, /clear, or a crash-restart) starts its running total from zero;
      // fold whatever the previous query last reported into the base so it isn't lost.
      return { ...withoutSuggestion(s), costBaseUsd: s.costBaseUsd + s.lastQueryCostUsd, lastQueryCostUsd: 0, tasks: [] }
    case 'cli-version':
      return { ...s, version: e.version }
    case 'suggestion':
      // Enter on an empty composer sends it as-is, so never offer one that would run a slash command.
      return e.text.trimStart().startsWith('/') ? withoutSuggestion(s) : { ...s, suggestion: e.text }
    case 'init':
      return {
        ...s,
        sessionId: e.sessionId,
        model: e.model,
        permissionMode: e.permissionMode,
        slashCommands: e.slashCommands,
        ...(e.version ? { version: e.version } : {}),
      }
    case 'mode':
      return { ...s, permissionMode: e.permissionMode }
    case 'model':
      return { ...s, model: e.resolvedModel ?? e.model }
    case 'effort':
      return { ...s, effort: e.effort }
    case 'dirs':
      return { ...s, dirs: e.dirs }
    case 'remote':
      return { ...s, remote: e.remote }
    case 'user':
      return push(withoutSuggestion(s), { type: 'user', id: e.id, text: e.text, images: e.images })
    case 'text-delta': {
      const i = lastIndexWhere(s, (it) => it.type === 'text' && it.key === e.key)
      if (i < 0) {
        return push(s, { type: 'text', key: e.key, text: e.text, final: false, ...(e.parentToolUseId ? { parentToolUseId: e.parentToolUseId } : {}) })
      }
      const item = s.items[i] as TextItem
      return item.final ? s : replaceAt(s, i, { ...item, text: item.text + e.text })
    }
    case 'text': {
      const item: TextItem = { type: 'text', key: e.key, text: e.text, final: true, ...(e.parentToolUseId ? { parentToolUseId: e.parentToolUseId } : {}) }
      const i = lastIndexWhere(s, (it) => it.type === 'text' && it.key === e.key)
      return i < 0 ? push(s, item) : replaceAt(s, i, item)
    }
    case 'thinking':
      return lastIndexWhere(s, (it) => it.type === 'thinking' && it.key === e.key) >= 0 ? s : push(s, { type: 'thinking', key: e.key, text: e.text })
    case 'tool-start': {
      const i = lastIndexWhere(s, (it) => it.type === 'tool' && it.id === e.id)
      const base: ToolItem = { type: 'tool', id: e.id, name: e.name, input: e.input, ...(e.parentToolUseId ? { parentToolUseId: e.parentToolUseId } : {}) }
      return i < 0 ? push(s, base) : replaceAt(s, i, { ...(s.items[i] as ToolItem), input: e.input })
    }
    case 'tool-result': {
      const i = lastIndexWhere(s, (it) => it.type === 'tool' && it.id === e.id)
      return i < 0 ? s : replaceAt(s, i, { ...(s.items[i] as ToolItem), output: e.output, isError: e.isError })
    }
    case 'permission-request':
      return push(s, {
        type: 'permission',
        requestId: e.requestId,
        toolName: e.toolName,
        input: e.input,
        canAlwaysAllow: e.canAlwaysAllow,
        ...(e.title ? { title: e.title } : {}),
      })
    case 'permission-resolved': {
      const i = lastIndexWhere(s, (it) => it.type === 'permission' && it.requestId === e.requestId)
      return i < 0 ? s : replaceAt(s, i, { ...(s.items[i] as PermissionItem), decision: e.decision })
    }
    case 'stats':
      // total_cost_usd is cumulative per query; `query-start` is what rolls the base forward.
      // A `result` (which stats mirrors) also ends the turn: any still-"running" foreground task
      // (background === false) never got its own task-done, so settle it here (mirrors AgentSession
      // dropping foreground ids from its own runningTasks on the same message).
      return {
        ...s,
        stats: e,
        lastQueryCostUsd: e.costUsd,
        totalCostUsd: s.costBaseUsd + e.costUsd,
        tasks: s.tasks.map((t) => (t.status === 'running' && !t.background ? { ...t, status: 'completed' } : t)),
      }
    case 'rate-limit':
      // Account-wide, not per chat: kept in the agents store (see handleAgentEvent).
      return s
    case 'error': {
      const action = e.action ?? inferAction(e.message)
      return push(s, { type: 'error', id: `err-${s.items.length}`, message: e.message, ...(action ? { action } : {}) })
    }
    case 'task-started':
      return {
        ...s,
        tasks: [
          ...s.tasks.filter((t) => t.id !== e.id),
          {
            id: e.id,
            description: e.description,
            status: 'running',
            background: e.background,
            ...(e.toolUseId ? { toolUseId: e.toolUseId } : {}),
            ...(e.taskType ? { taskType: e.taskType } : {}),
            ...(e.subagentType ? { subagentType: e.subagentType } : {}),
            ...(e.ambient ? { ambient: true } : {}),
          },
        ],
      }
    case 'tasks-backgrounded':
      return { ...s, tasks: s.tasks.map((t) => (t.status === 'running' ? { ...t, background: true } : t)) }
    case 'task-backgrounded': {
      // The CLI moved this one task to the background on its own (not via Ctrl+B); flip only it,
      // so the next `stats` doesn't settle it as a still-foreground task.
      if (!s.tasks.some((t) => t.id === e.id)) return s
      return { ...s, tasks: s.tasks.map((t) => (t.id === e.id ? { ...t, background: true } : t)) }
    }
    case 'task-progress': {
      if (!s.tasks.some((t) => t.id === e.id)) return s
      return {
        ...s,
        tasks: s.tasks.map((t) =>
          t.id === e.id
            ? { ...t, ...(e.description ? { description: e.description } : {}), ...(e.lastToolName ? { lastToolName: e.lastToolName } : {}), totalTokens: e.totalTokens, toolUses: e.toolUses, durationMs: e.durationMs }
            : t,
        ),
      }
    }
    case 'task-done': {
      const task = s.tasks.find((t) => t.id === e.id)
      if (!task) return s
      // task_updated settles a task with summary: '' (it never carries one); keep whatever
      // task-progress/task_notification already reported rather than blanking it out.
      const next = { ...s, tasks: s.tasks.map((t) => (t.id === e.id ? { ...t, status: e.status, ...(e.summary ? { summary: e.summary } : {}) } : t)) }
      // Watchers (ambient) come and go on their own; announcing each one would be noise.
      if (!task.background || task.ambient || e.status === 'running') return next
      return upsertNote(next, noteFor(task, e.status, e.summary))
    }
    case 'task-note':
      return upsertNote(s, e.note)
  }
}

export function reduceAll(events: AgentEvent[], start: ChatState = initialChat): ChatState {
  return events.reduce(reduceChat, start)
}

export function pendingPermission(s: ChatState): PermissionItem | undefined {
  return s.items.find((it): it is PermissionItem => it.type === 'permission' && !it.decision)
}
