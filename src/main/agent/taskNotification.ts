import type { TaskNote } from '@shared/agent'

/**
 * When a background agent or command finishes, Claude Code tells the main model by storing a
 * user message like this one in the transcript:
 *
 *   <task-notification>
 *   <task-id>a4aff937a6d2c8303</task-id>
 *   <output-file>/private/tmp/…/a4aff937a6d2c8303.output</output-file>
 *   <status>completed</status>
 *   <summary>Agent "Builder check on design doc" finished</summary>
 *   <usage><subagent_tokens>72602</subagent_tokens><tool_uses>0</tool_uses><duration_ms>8571</duration_ms></usage>
 *   </task-notification>
 *
 * It is meant for the model, not the person, so the chat shows it as a TaskNote instead.
 */
const BLOCK = /<task-notification>([\s\S]*?)<\/task-notification>/g

const unescape = (s: string): string =>
  s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')

const tag = (body: string, name: string): string | undefined => {
  const m = new RegExp(`<${name}>([\\s\\S]*?)</${name}>`).exec(body)
  const value = m?.[1]?.trim()
  return value ? unescape(value) : undefined
}

const count = (body: string, ...names: string[]): number | undefined => {
  for (const name of names) {
    const n = Number(tag(body, name))
    if (tag(body, name) !== undefined && Number.isFinite(n)) return n
  }
  return undefined
}

const STATUS: Record<string, TaskNote['status']> = { completed: 'completed', failed: 'failed', killed: 'stopped', stopped: 'stopped' }

/** True when the text is only Claude Code's task notification(s), nothing the person typed. */
export const isTaskNotification = (text: string): boolean => text.trimStart().startsWith('<task-notification>')

export function parseTaskNotifications(text: string): TaskNote[] {
  const notes: TaskNote[] = []
  for (const match of text.matchAll(BLOCK)) {
    const body = match[1] ?? ''
    const taskId = tag(body, 'task-id')
    const status = STATUS[tag(body, 'status') ?? '']
    if (!taskId || !status) continue
    const summary = tag(body, 'summary')
    // "Agent "X" finished", "Background command "X" completed (exit code 0)": the quoted part names it.
    const quoted = summary ? /"([^"]+)"/.exec(summary)?.[1] : undefined
    const kind: TaskNote['kind'] = /^agent\b/i.test(summary ?? '') ? 'agent' : /\bcommand\b/i.test(summary ?? '') ? 'command' : 'task'
    const totalTokens = count(body, 'subagent_tokens', 'total_tokens')
    const toolUses = count(body, 'tool_uses')
    const durationMs = count(body, 'duration_ms')
    const outputFile = tag(body, 'output-file')
    notes.push({
      taskId,
      kind,
      description: quoted ?? summary ?? 'Tarefa em segundo plano',
      status,
      ...(summary ? { summary } : {}),
      ...(totalTokens !== undefined ? { totalTokens } : {}),
      ...(toolUses !== undefined ? { toolUses } : {}),
      ...(durationMs !== undefined ? { durationMs } : {}),
      ...(outputFile ? { outputFile } : {}),
    })
  }
  return notes
}
