/** A plain word of the draft that the spell checker may judge, with where it sits. */
export type SpellToken = { word: string; start: number; end: number }

export type SpellIssue = { word: string; guesses: string[] }

const MIN_LENGTH = 3
/** Punctuation that may wrap a word in prose: "word," (word) «word» word… */
const EDGE = /^[\s"'“”‘’«»()[\]{}<>.,;:!?…]+|[\s"'“”‘’«»()[\]{}<>.,;:!?…]+$/gu

/**
 * Words worth spell checking: letters only, at least 3, not in code (`inline` or ``` fenced ```).
 * Anything that looks like a name or an identifier is skipped: nx-ui, papersystem-email-api,
 * iaAgent, ERP, paths, @mentions, /commands, snake_case, words with digits.
 * The word the caret is touching is left out too: it may still be half typed.
 */
export function spellTokens(text: string, caret: number): SpellToken[] {
  const masked = maskCode(text)
  const tokens: SpellToken[] = []
  for (const m of masked.matchAll(/\S+/gu)) {
    const raw = m[0]
    const trimmed = raw.replace(EDGE, '')
    if (!trimmed) continue
    const start = m.index + raw.indexOf(trimmed)
    const end = start + trimmed.length
    if (caret >= start && caret <= end) continue
    if (trimmed.length < MIN_LENGTH || !/^\p{L}+$/u.test(trimmed)) continue
    // Capitals only allowed as the first letter: iaAgent, ERP, NestJS are names, not prose.
    if (/\p{Lu}/u.test(trimmed.slice(1))) continue
    tokens.push({ word: trimmed, start, end })
  }
  return tokens
}

/** Replaces code spans/blocks with spaces, keeping every offset where it was. */
function maskCode(text: string): string {
  const blank = (s: string) => s.replace(/[^\n]/g, ' ')
  return text.replace(/```[\s\S]*?(```|$)/g, blank).replace(/`[^`\n]*`/g, blank)
}

/** Distinct words to ask about, in a stable order. */
export function uniqueWords(tokens: SpellToken[]): string[] {
  return [...new Set(tokens.map((t) => t.word))]
}

/** Misspelled words that have something to offer, in the order they appear in the draft. */
export function spellIssues(tokens: SpellToken[], misspelled: Record<string, string[]>, ignored: ReadonlySet<string>): SpellIssue[] {
  const seen = new Set<string>()
  const issues: SpellIssue[] = []
  for (const { word } of tokens) {
    if (seen.has(word) || ignored.has(word)) continue
    seen.add(word)
    const guesses = misspelled[word]
    // No guess means nothing to click: likely a name (papersystem). The red underline still shows it.
    if (guesses && guesses.length > 0) issues.push({ word, guesses })
  }
  return issues
}

/** "Nao" + "não" → "Não": the fix keeps the capital the user typed. */
export function matchCase(original: string, replacement: string): string {
  const first = original[0]
  if (first && first !== first.toLowerCase() && replacement) return replacement[0]!.toUpperCase() + replacement.slice(1)
  return replacement
}

/**
 * Swaps every checked occurrence of `word` for `replacement` (case kept per occurrence) and moves the
 * caret along with the text before it.
 */
export function applyFix(text: string, caret: number, word: string, replacement: string): { text: string; caret: number } {
  const hits = spellTokens(text, -1).filter((t) => t.word === word)
  let next = text
  let nextCaret = caret
  for (const t of [...hits].reverse()) {
    const fixed = matchCase(t.word, replacement)
    next = next.slice(0, t.start) + fixed + next.slice(t.end)
    if (caret >= t.end) nextCaret += fixed.length - (t.end - t.start)
  }
  return { text: next, caret: nextCaret }
}
