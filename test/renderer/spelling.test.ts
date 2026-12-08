import { describe, expect, it } from 'vitest'
import { applyFix, matchCase, spellIssues, spellTokens, uniqueWords } from '../../src/renderer/src/agent/spelling'

const words = (text: string, caret = -1) => spellTokens(text, caret).map((t) => t.word)

describe('spellTokens', () => {
  it('keeps prose words, strips the punctuation around them', () => {
    expect(words('Onde se nao estiver, (configurado) usa "smtp".')).toEqual(['Onde', 'nao', 'estiver', 'configurado', 'usa', 'smtp'])
  })

  it('skips names and identifiers', () => {
    expect(words('no nx-ui e papersystem-email-api. iaAgent ERP src/main @agent /resume snake_case v2 e-mail')).toEqual([])
  })

  it('skips short words and code', () => {
    expect(words('a de `nao` aqui\n```\ntambem\n```\nfim')).toEqual(['aqui', 'fim'])
  })

  it('leaves out the word the caret touches (still being typed)', () => {
    expect(words('preciso tambe', 13)).toEqual(['preciso'])
    expect(words('preciso tambem ', 15)).toEqual(['preciso', 'tambem'])
  })

  it('records where each word sits', () => {
    expect(spellTokens('se nao,', -1)).toEqual([{ word: 'nao', start: 3, end: 6 }])
  })
})

describe('spellIssues', () => {
  const tokens = spellTokens('nao tambem papersystem nao erp', -1)
  it('one issue per misspelled word with guesses, in draft order, minus ignored ones', () => {
    const misspelled = { nao: ['não'], papersystem: [], tambem: ['também'], erp: ['era'] }
    expect(spellIssues(tokens, misspelled, new Set(['erp']))).toEqual([
      { word: 'nao', guesses: ['não'] },
      { word: 'tambem', guesses: ['também'] },
    ])
  })
  it('uniqueWords asks about each word once', () => {
    expect(uniqueWords(tokens)).toEqual(['nao', 'tambem', 'papersystem', 'erp'])
  })
})

describe('applyFix', () => {
  it('fixes every occurrence, keeping a capital per occurrence', () => {
    expect(matchCase('Nao', 'não')).toBe('Não')
    expect(applyFix('nao sei. Nao mesmo', 0, 'nao', 'não').text).toBe('não sei. Nao mesmo')
  })

  it('moves the caret by the length change of fixes before it', () => {
    const text = 'parametros e parametros fim'
    expect(applyFix(text, text.length, 'parametros', 'parâmetros')).toEqual({ text: 'parâmetros e parâmetros fim', caret: text.length })
    const caretMid = 'tambem aqui'.length
    expect(applyFix('tambem aqui tambem', caretMid, 'tambem', 'também ok')).toEqual({ text: 'também ok aqui também ok', caret: caretMid + 3 })
  })

  it('leaves names that contain the word alone', () => {
    expect(applyFix('nao-ui nao', 10, 'nao', 'não').text).toBe('nao-ui não')
  })
})
