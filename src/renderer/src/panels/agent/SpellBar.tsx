import { useEffect, useState, type MouseEvent } from 'react'
import { matchCase, spellIssues, spellTokens, uniqueWords, type SpellIssue } from '../../agent/spelling'

/** Pause in typing before the draft is checked: a word is judged once it's done, not per key. */
const DEBOUNCE_MS = 250
const MAX_ISSUES = 8
const MAX_GUESSES = 3

/**
 * Misspelled words of the draft, checked by the macOS spell checker (Portuguese first) through the
 * main process. Only new words cost a round trip: main caches every answer.
 */
export function useSpelling(text: string, caret: number, enabled: boolean) {
  const [issues, setIssues] = useState<SpellIssue[]>([])
  const [ignored, setIgnored] = useState<ReadonlySet<string>>(() => new Set())

  useEffect(() => {
    if (!enabled) {
      setIssues([])
      return
    }
    let cancelled = false
    const timer = setTimeout(() => {
      const tokens = spellTokens(text, caret)
      const words = uniqueWords(tokens).filter((w) => !ignored.has(w))
      if (words.length === 0) return setIssues([])
      window.api
        .invoke('spell:check', words)
        .then((misspelled) => {
          if (!cancelled) setIssues(spellIssues(tokens, misspelled, ignored).slice(0, MAX_ISSUES))
        })
        .catch((err) => console.error('[next-ide] spell check failed', err))
    }, DEBOUNCE_MS)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [text, caret, enabled, ignored])

  const ignore = (word: string) => {
    setIgnored((prev) => new Set(prev).add(word))
    setIssues((prev) => prev.filter((i) => i.word !== word))
  }
  const learn = (word: string) => {
    ignore(word)
    void window.api.invoke('spell:learn', word).catch((err) => console.error('[next-ide] spell learn failed', err))
  }
  return { issues, ignore, learn }
}

type Props = {
  issues: SpellIssue[]
  onFix(word: string, replacement: string): void
  onFixAll(): void
  onIgnore(word: string): void
  onLearn(word: string): void
}

// mousedown is cancelled on every button so the textarea keeps focus (and its caret) while fixing.
const keepFocus = (e: MouseEvent) => e.preventDefault()

export function SpellBar({ issues, onFix, onFixAll, onIgnore, onLearn }: Props) {
  if (issues.length === 0) return null
  return (
    <div data-testid="spell-bar" className="mb-1 flex flex-wrap items-center gap-1.5 px-1 text-xs">
      {issues.map(({ word, guesses }) => (
        <span key={word} data-testid="spell-issue" className="inline-flex items-center gap-0.5 rounded-lg bg-neutral-900 py-0.5 pr-0.5 pl-2 ring-1 ring-white/10">
          <span className="mr-1 text-neutral-500 line-through decoration-red-500/70">{word}</span>
          {guesses.slice(0, MAX_GUESSES).map((g) => {
            const fixed = matchCase(word, g)
            return (
              <button
                key={g}
                title={`Trocar “${word}” por “${fixed}”`}
                className="rounded-md px-1.5 py-0.5 text-neutral-100 transition hover:bg-white/10"
                onMouseDown={keepFocus}
                onClick={() => onFix(word, g)}
              >
                {fixed}
              </button>
            )
          })}
          <button
            aria-label={`Adicionar ${word} ao dicionário`}
            title="Adicionar ao dicionário"
            className="rounded-md px-1 py-0.5 text-neutral-500 transition hover:bg-white/10 hover:text-neutral-200"
            onMouseDown={keepFocus}
            onClick={() => onLearn(word)}
          >
            +
          </button>
          <button
            aria-label={`Ignorar ${word}`}
            title="Ignorar"
            className="rounded-md px-1 py-0.5 text-neutral-500 transition hover:bg-white/10 hover:text-neutral-200"
            onMouseDown={keepFocus}
            onClick={() => onIgnore(word)}
          >
            ×
          </button>
        </span>
      ))}
      {issues.length > 1 && (
        <button
          title="Troca cada palavra pela primeira sugestão"
          className="rounded-lg px-2 py-0.5 text-neutral-400 transition hover:bg-white/10 hover:text-neutral-100"
          onMouseDown={keepFocus}
          onClick={onFixAll}
        >
          Corrigir tudo
        </button>
      )}
    </div>
  )
}
