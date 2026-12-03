import { describe, expect, it } from 'vitest'
import { isMermaidLang, mermaidKind } from '@renderer/agent/mermaidSource'

describe('mermaidSource', () => {
  it('recognises the mermaid fence in any case', () => {
    expect(isMermaidLang('mermaid')).toBe(true)
    expect(isMermaidLang('Mermaid')).toBe(true)
    expect(isMermaidLang('ts')).toBe(false)
    expect(isMermaidLang(undefined)).toBe(false)
  })

  it('labels the diagram by its first keyword', () => {
    expect(mermaidKind('flowchart TD\n  A --> B')).toBe('Fluxograma')
    expect(mermaidKind('graph LR\nA-->B')).toBe('Fluxograma')
    expect(mermaidKind('sequenceDiagram\nA->>B: hi')).toBe('Sequência')
    expect(mermaidKind('erDiagram\n  A ||--o{ B : has')).toBe('Diagrama ER')
  })

  it('skips front matter, comments and blank lines', () => {
    expect(mermaidKind('---\ntitle: x\n---\n\n%% note\nstateDiagram-v2\n[*] --> A')).toBe('Estados')
  })

  it('falls back to a generic label', () => {
    expect(mermaidKind('somethingNew\nA')).toBe('Diagrama')
    expect(mermaidKind('')).toBe('Diagrama')
  })
})
