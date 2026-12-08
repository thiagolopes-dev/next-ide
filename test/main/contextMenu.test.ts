import { describe, expect, it } from 'vitest'
import { contextMenuTemplate, type ContextMenuInput } from '../../src/main/contextMenu'

const flags = { canUndo: true, canRedo: true, canCut: true, canCopy: true, canPaste: true, canDelete: true, canSelectAll: true, canEditRichly: false }
const input = (over: Partial<ContextMenuInput>): ContextMenuInput => ({
  misspelledWord: '',
  dictionarySuggestions: [],
  isEditable: false,
  selectionText: '',
  editFlags: flags,
  ...over,
})

function setup(over: Partial<ContextMenuInput>) {
  const calls: string[] = []
  const items = contextMenuTemplate(input(over), { replace: (w) => void calls.push(`replace:${w}`), learn: (w) => void calls.push(`learn:${w}`) })
  return { items, calls, labels: items.map((i) => i.label ?? '—') }
}

describe('contextMenuTemplate', () => {
  it('misspelled word in a field: suggestions first, then add to dictionary, then edit actions', () => {
    const { items, calls, labels } = setup({ isEditable: true, misspelledWord: 'nao', dictionarySuggestions: ['não', 'ano'] })
    expect(labels).toEqual(['não', 'ano', 'Adicionar “nao” ao dicionário', '—', 'Recortar', 'Copiar', 'Colar', '—', 'Selecionar tudo'])
    ;(items[0]!.click as () => void)()
    ;(items[2]!.click as () => void)()
    expect(calls).toEqual(['replace:não', 'learn:nao'])
  })

  it('misspelled word without suggestions says so', () => {
    const { items } = setup({ isEditable: true, misspelledWord: 'papersystem' })
    expect(items[0]).toMatchObject({ label: 'Sem sugestões', enabled: false })
  })

  it('selected text outside a field: copy only; nothing to offer: no menu', () => {
    expect(setup({ selectionText: 'oi' }).labels).toEqual(['Copiar'])
    expect(setup({}).items).toEqual([])
  })
})
