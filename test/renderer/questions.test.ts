import { describe, expect, it } from 'vitest'
import { answersFromResult, answerText, buildAnswers, parseQuestions, type Question } from '@renderer/agent/questions'

const Q1: Question = {
  question: 'Qual banco usar?',
  header: 'Banco',
  options: [
    { label: 'Postgres', description: 'Relacional' },
    { label: 'MySQL', description: 'Também' },
  ],
  multiSelect: false,
}
const Q2: Question = { question: 'Quais recursos?', header: 'Recursos', options: [{ label: 'Auth', description: '' }, { label: 'Cache', description: '' }, { label: 'Logs', description: '' }], multiSelect: true }

describe('questions', () => {
  it('parseQuestions reads the tool input and rejects other shapes', () => {
    expect(parseQuestions({ questions: [Q1, { ...Q2, options: [...Q2.options, { label: ' ', description: 'x' }] }] })).toEqual([Q1, Q2])
    expect(parseQuestions({ questions: [{ ...Q1, preview: undefined, options: [{ label: 'A', description: 'd', preview: 'code' }] }] })?.[0]?.options[0]).toEqual({ label: 'A', description: 'd', preview: 'code' })
    expect(parseQuestions({})).toBeNull()
    expect(parseQuestions({ questions: [] })).toBeNull()
    expect(parseQuestions({ questions: [{ header: 'x', options: [] }] })).toBeNull()
    expect(parseQuestions(null)).toBeNull()
  })

  it('answerText keeps option order and appends the typed text', () => {
    expect(answerText(Q2, { labels: ['Logs', 'Auth'], other: '' })).toBe('Auth, Logs')
    expect(answerText(Q2, { labels: ['Cache'], other: '  Filas ' })).toBe('Cache, Filas')
    expect(answerText(Q1, { labels: [], other: 'SQLite' })).toBe('SQLite')
    expect(answerText(Q1, { labels: [], other: '  ' })).toBe('')
  })

  it('buildAnswers keys by question text and leaves unanswered ones out', () => {
    expect(buildAnswers([Q1, Q2], [{ labels: ['MySQL'], other: '' }, undefined])).toEqual({ 'Qual banco usar?': 'MySQL' })
  })

  it('answersFromResult reads the CLI tool result back', () => {
    const out = 'User has answered your questions: "Qual banco usar?"="Postgres", "Quais recursos?"="Auth, Logs". You can now continue with the user\'s answers in mind.'
    expect(answersFromResult([Q1, Q2], out)).toEqual({ 'Qual banco usar?': 'Postgres', 'Quais recursos?': 'Auth, Logs' })
    expect(answersFromResult([Q1], 'negado')).toEqual({})
    expect(answersFromResult([Q1], undefined)).toEqual({})
  })
})
