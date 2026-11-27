export type ComposerKeyInput = {
  key: string
  shiftKey: boolean
  isComposing: boolean
  text: string
  busy: boolean
  hasHistory: boolean
  /** Predicted next prompt shown as ghost text; only offered while the input is empty. */
  suggestion?: string
}

/** Esc Esc (the CLI's shortcut for /rewind). */
export function isDoubleEscape(previous: number | null, now: number, windowMs = 500): boolean {
  return previous !== null && now - previous <= windowMs
}

/** Ctrl+B (the CLI's "run in background"); Cmd+B is left to the app. */
export function isBackgroundKey(e: { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean }): boolean {
  return e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'b'
}

export type ComposerKeyAction = 'send' | 'interrupt' | 'history' | 'accept-suggestion' | 'send-suggestion'

export function composerKeyAction(e: ComposerKeyInput): ComposerKeyAction | null {
  const suggested = e.text === '' && Boolean(e.suggestion)
  if (suggested && e.key === 'Tab' && !e.shiftKey && !e.isComposing) return 'accept-suggestion'
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) return suggested ? 'send-suggestion' : 'send'
  if (e.key === 'Escape' && e.busy) return 'interrupt'
  if (e.key === 'ArrowUp' && e.text === '' && e.hasHistory) return 'history'
  return null
}
