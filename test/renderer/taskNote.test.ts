import { describe, expect, it } from 'vitest'
import { formatDuration, formatTokens, noteMeta, noteTitle } from '@renderer/agent/taskNote'
import { reduceAll } from '@renderer/agent/chatReducer'

describe('task note formatting', () => {
  it('formats durations and tokens in pt-BR', () => {
    expect(formatDuration(8571)).toBe('8,6s')
    expect(formatDuration(125_000)).toBe('2min 5s')
    expect(formatDuration(120_000)).toBe('2min')
    expect(formatTokens(950)).toBe('950 tokens')
    expect(formatTokens(72602)).toBe('72,6k tokens')
    expect(formatTokens(1_250_000)).toBe('1,3M tokens')
  })

  it('titles by kind and status, and lists only the facts it has', () => {
    const note = { taskId: 't', kind: 'agent', description: 'd', status: 'completed', durationMs: 8571, totalTokens: 72602, toolUses: 0 } as const
    expect(noteTitle(note)).toBe('Agente concluiu')
    expect(noteTitle({ ...note, kind: 'command', status: 'failed' })).toBe('Comando falhou')
    expect(noteMeta(note)).toEqual(['8,6s', '72,6k tokens'])
    expect(noteMeta({ ...note, toolUses: 1 })).toContain('1 ferramenta')
  })
})

describe('reduceChat task notes', () => {
  const started = { kind: 'task-started', id: 't1', description: 'Revisar spec', background: true, taskType: 'local_agent' } as const
  const progress = { kind: 'task-progress', id: 't1', totalTokens: 5000, toolUses: 3, durationMs: 4000 } as const

  it('adds one note when a background task finishes, even if task-done arrives twice', () => {
    const s = reduceAll([
      started,
      progress,
      { kind: 'task-done', id: 't1', status: 'completed', summary: '' },
      { kind: 'task-done', id: 't1', status: 'completed', summary: 'Agent "Revisar spec" finished' },
    ])
    const notes = s.items.filter((it) => it.type === 'task-note')
    expect(notes).toHaveLength(1)
    expect(notes[0]).toEqual({
      type: 'task-note',
      note: { taskId: 't1', kind: 'agent', description: 'Revisar spec', status: 'completed', summary: 'Agent "Revisar spec" finished', totalTokens: 5000, toolUses: 3, durationMs: 4000 },
    })
  })

  it('stays quiet for foreground and ambient tasks', () => {
    const fg = reduceAll([{ ...started, background: false }, { kind: 'task-done', id: 't1', status: 'completed', summary: '' }])
    const ambient = reduceAll([{ ...started, ambient: true }, { kind: 'task-done', id: 't1', status: 'completed', summary: '' }])
    expect(fg.items).toEqual([])
    expect(ambient.items).toEqual([])
  })

  it('keeps notes read back from the transcript', () => {
    const note = { taskId: 'a', kind: 'agent', description: 'x', status: 'failed' } as const
    expect(reduceAll([{ kind: 'task-note', note }]).items).toEqual([{ type: 'task-note', note }])
  })
})
