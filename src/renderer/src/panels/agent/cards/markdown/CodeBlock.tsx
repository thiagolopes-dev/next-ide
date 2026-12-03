import { useEffect, useState } from 'react'
import { highlight } from '../../../../files/highlighter'
import { langForFence } from '../../../../files/languages'
import { BlockCard, CopyButton } from './BlockCard'

export function CodeBlock({ lang, text }: { lang: string | undefined; text: string }) {
  const [html, setHtml] = useState<string | null>(null)
  useEffect(() => {
    const target = lang ? langForFence(lang) : 'text'
    if (target === 'text') {
      setHtml(null)
      return
    }
    let alive = true
    highlight(text, target)
      .then((h) => alive && setHtml(h))
      .catch(() => alive && setHtml(null))
    return () => {
      alive = false
    }
  }, [lang, text])
  return (
    <BlockCard label={lang || 'texto'} actions={<CopyButton text={text} />} testId="code-card">
      {html ? (
        // shiki escapes the source text; the markup is its own <pre><code>.
        <div data-testid="code-block" className="chat-code overflow-x-auto px-3.5 py-3 text-xs leading-relaxed" dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        <pre data-testid="code-block" className="overflow-x-auto px-3.5 py-3 font-mono text-xs leading-relaxed text-neutral-300">
          <code>{text}</code>
        </pre>
      )}
    </BlockCard>
  )
}
