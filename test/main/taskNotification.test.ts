import { describe, expect, it } from 'vitest'
import { historyToEvents } from '../../src/main/agent/normalize'
import { isTaskNotification, parseTaskNotifications } from '../../src/main/agent/taskNotification'

const agentDone = `<task-notification>
<task-id>a4aff937a6d2c8303</task-id>
<tool-use-id>toolu_017nTbdcEcK1BDuwmUVnPfQ4</tool-use-id>
<output-file>/private/tmp/claude-501/tasks/a4aff937a6d2c8303.output</output-file>
<status>completed</status>
<summary>Agent "Builder check on design doc" finished</summary>
<note>A task-notification fires each time this agent stops.</note>
<result>This agent's report was delivered to you as a message.
</result>
<usage><subagent_tokens>72602</subagent_tokens><tool_uses>0</tool_uses>
<duration_ms>8571</duration_ms></usage>
</task-notification>`

describe('parseTaskNotifications', () => {
  it('reads a finished agent', () => {
    expect(parseTaskNotifications(agentDone)).toEqual([
      {
        taskId: 'a4aff937a6d2c8303',
        kind: 'agent',
        description: 'Builder check on design doc',
        status: 'completed',
        summary: 'Agent "Builder check on design doc" finished',
        totalTokens: 72602,
        toolUses: 0,
        durationMs: 8571,
        outputFile: '/private/tmp/claude-501/tasks/a4aff937a6d2c8303.output',
      },
    ])
  })

  it('reads a killed background command and maps it to stopped', () => {
    const [note] = parseTaskNotifications(
      '<task-notification><task-id>b1</task-id><status>killed</status><summary>Background command &quot;npm run dev&quot; was stopped</summary></task-notification>',
    )
    expect(note).toEqual({ taskId: 'b1', kind: 'command', description: 'npm run dev', status: 'stopped', summary: 'Background command "npm run dev" was stopped' })
  })

  it('reads several notifications in one message and skips malformed ones', () => {
    const text = `${agentDone}\n<task-notification><task-id>x</task-id><status>weird</status></task-notification>\n<task-notification><task-id>c</task-id><status>failed</status></task-notification>`
    expect(parseTaskNotifications(text).map((n) => [n.taskId, n.status, n.description])).toEqual([
      ['a4aff937a6d2c8303', 'completed', 'Builder check on design doc'],
      ['c', 'failed', 'Tarefa em segundo plano'],
    ])
  })

  it('only claims messages that start with the tag', () => {
    expect(isTaskNotification(`  \n${agentDone}`)).toBe(true)
    expect(isTaskNotification(`olha isso: ${agentDone}`)).toBe(false)
  })
})

describe('historyToEvents with task notifications', () => {
  it('turns the stored notification into a task-note instead of a user bubble', () => {
    const out = historyToEvents([
      { type: 'user', uuid: 'u1', message: { role: 'user', content: 'faz o desenho' } },
      { type: 'user', uuid: 'u2', message: { role: 'user', content: [{ type: 'text', text: agentDone }] } },
    ])
    expect(out.map((e) => e.kind)).toEqual(['user', 'task-note'])
    expect(out[1]).toMatchObject({ kind: 'task-note', note: { taskId: 'a4aff937a6d2c8303', status: 'completed' } })
  })
})
