import type { ContextMenuParams, MenuItemConstructorOptions } from 'electron'

export type ContextMenuInput = Pick<ContextMenuParams, 'misspelledWord' | 'dictionarySuggestions' | 'isEditable' | 'selectionText' | 'editFlags'>

export type ContextMenuActions = {
  /** Swaps the misspelled word under the cursor for `word` (webContents.replaceMisspelling). */
  replace(word: string): void
  /** Adds the word to the user's dictionary (the macOS one, shared with other apps). */
  learn(word: string): void
}

const MAX_SUGGESTIONS = 6

/**
 * Electron shows no context menu by default: this is the one for text. A misspelled word gets the
 * spell checker's suggestions on top; editable fields get cut/copy/paste; a selection gets copy.
 * Empty when there is nothing to offer (the caller then shows no menu at all).
 */
export function contextMenuTemplate(params: ContextMenuInput, actions: ContextMenuActions): MenuItemConstructorOptions[] {
  const items: MenuItemConstructorOptions[] = []
  const word = params.misspelledWord
  if (params.isEditable && word) {
    const suggestions = params.dictionarySuggestions.slice(0, MAX_SUGGESTIONS)
    if (suggestions.length === 0) items.push({ label: 'Sem sugestões', enabled: false })
    for (const s of suggestions) items.push({ label: s, click: () => actions.replace(s) })
    items.push({ label: `Adicionar “${word}” ao dicionário`, click: () => actions.learn(word) })
    items.push({ type: 'separator' })
  }
  if (params.isEditable) {
    items.push(
      { label: 'Recortar', role: 'cut', enabled: params.editFlags.canCut },
      { label: 'Copiar', role: 'copy', enabled: params.editFlags.canCopy },
      { label: 'Colar', role: 'paste', enabled: params.editFlags.canPaste },
      { type: 'separator' },
      { label: 'Selecionar tudo', role: 'selectAll', enabled: params.editFlags.canSelectAll },
    )
  } else if (params.selectionText.trim()) {
    items.push({ label: 'Copiar', role: 'copy', enabled: params.editFlags.canCopy })
  }
  return items
}
