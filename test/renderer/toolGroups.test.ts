import { describe, expect, it } from 'vitest'
import type { ChatItem, ToolItem } from '@renderer/agent/chatReducer'
import { groupChatRows, summarizeTools, toolTarget } from '@renderer/agent/toolGroups'

const tool = (id: string, name: string, input: unknown, output?: string, isError?: boolean): ToolItem => ({
  type: 'tool',
  id,
  name,
  input,
  ...(output !== undefined ? { output } : {}),
  ...(isError ? { isError } : {}),
})
const keyOf = (item: ChatItem): string => ('id' in item ? item.id : 'key' in item ? item.key : '')

describe('groupChatRows', () => {
  it('joins consecutive tools and the thinking between them into one run', () => {
    const items: ChatItem[] = [
      { type: 'user', id: 'u', text: 'oi', images: [] },
      tool('a', 'Bash', { command: 'ls' }, 'x'),
      { type: 'thinking', key: 'th', text: 'hmm' },
      tool('b', 'Read', { file_path: '/a/b.ts' }, 'y'),
      { type: 'text', key: 't', text: 'pronto', final: true },
    ]
    const rows = groupChatRows(items, keyOf)
    expect(rows.map((r) => r.kind)).toEqual(['item', 'tools', 'item'])
    const group = rows[1]
    expect(group?.kind === 'tools' && group.items.map(keyOf)).toEqual(['a', 'th', 'b'])
    expect(group?.kind === 'tools' && group.key).toBe('group:a')
  })

  it('keeps subagents and task lists out of runs', () => {
    const items: ChatItem[] = [tool('a', 'Bash', { command: 'ls' }, 'x'), tool('t', 'Task', { description: 'x' }), tool('c', 'TodoWrite', { todos: [] }, 'ok')]
    expect(groupChatRows(items, keyOf).map((r) => r.kind)).toEqual(['tools', 'item', 'item'])
  })

  it('thinking with no tool around it stays a single item', () => {
    const items: ChatItem[] = [
      { type: 'thinking', key: 'th', text: 'hmm' },
      { type: 'text', key: 't', text: 'x', final: true },
    ]
    expect(groupChatRows(items, keyOf).map((r) => r.kind)).toEqual(['item', 'item'])
  })
})

describe('summarizeTools', () => {
  it('counts finished calls by kind and failures', () => {
    const s = summarizeTools([
      tool('1', 'Bash', { command: 'a' }, 'x'),
      tool('2', 'Bash', { command: 'b' }, 'boom', true),
      tool('3', 'Read', { file_path: '/x/y.ts' }, 'z'),
      tool('4', 'Bash', { command: 'c' }, 'x'),
    ])
    expect(s.label).toBe('Executou 3 comandos, leu 1 arquivo (1 falha)')
    expect(s.running).toBeNull()
    expect(s.failures).toBe(1)
  })

  it('describes the call still running', () => {
    const s = summarizeTools([tool('1', 'Grep', { pattern: 'foo' }, 'x'), tool('2', 'Bash', { command: 'npm test\n--watch' })])
    expect(s.label).toBe('Fez 1 busca')
    expect(s.running).toBe('Executando npm test…')
  })

  it('names unknown tools', () => {
    expect(summarizeTools([tool('1', 'mcp__x__y', {})]).running).toBe('Usando mcp__x__y…')
  })
})

describe('toolTarget', () => {
  it('uses the file name for file tools and the command for Bash', () => {
    expect(toolTarget(tool('1', 'Read', { file_path: '/a/b/c.ts' }))).toBe('c.ts')
    expect(toolTarget(tool('1', 'Bash', { command: 'git status' }))).toBe('git status')
  })
})
