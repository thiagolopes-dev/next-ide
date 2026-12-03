import { useContext, useEffect, useState } from 'react'
import { renderMermaid, type MermaidResult } from '../../../../agent/mermaidRender'
import { mermaidKind } from '../../../../agent/mermaidSource'
import { BlockCard, CopyButton, HeaderButton, MarkdownSourceContext } from './BlockCard'
import { CodeBlock } from './CodeBlock'

type State = { status: 'pending' } | { status: 'ok'; result: MermaidResult } | { status: 'error'; message: string }

/** ```mermaid fence drawn as a diagram, like Claude Desktop; falls back to the source while streaming or on a syntax error. */
export function MermaidBlock({ text }: { text: string }) {
  const { streaming } = useContext(MarkdownSourceContext)
  const [state, setState] = useState<State>({ status: 'pending' })
  const [showCode, setShowCode] = useState(false)
  const [expanded, setExpanded] = useState(false)

  useEffect(() => {
    let alive = true
    // While the message streams the fence grows a line at a time: wait for it to settle.
    const timer = setTimeout(
      () => {
        renderMermaid(text)
          .then((result) => alive && setState({ status: 'ok', result }))
          .catch((err: unknown) => {
            if (!alive) return
            // A half-written diagram fails to parse: keep the last good drawing until the message ends.
            if (streaming) setState((prev) => (prev.status === 'ok' ? prev : { status: 'pending' }))
            else
              setState({
                status: 'error',
                message: err instanceof Error ? (err.message.split('\n')[0] ?? '') : String(err),
              })
          })
      },
      streaming ? 400 : 0,
    )
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [text, streaming])

  useEffect(() => {
    if (!expanded) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setExpanded(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [expanded])

  if (state.status === 'error') {
    return (
      <div data-testid="mermaid-error">
        <CodeBlock lang="mermaid" text={text} />
        <div className="-mt-2 mb-3 px-1 text-[11px] text-neutral-500">Não deu para desenhar o diagrama: {state.message}</div>
      </div>
    )
  }

  const kind = mermaidKind(text)
  const nodes = state.status === 'ok' ? state.result.nodes : 0
  const svg = state.status === 'ok' ? state.result.svg : ''
  return (
    <>
      <BlockCard
        label={kind}
        testId="mermaid-card"
        meta={nodes > 0 && kind === 'Fluxograma' ? `${nodes} etapas` : undefined}
        actions={
          <>
            {svg && (
              <HeaderButton onClick={() => setShowCode((v) => !v)} active={showCode}>
                {showCode ? 'Diagrama' : 'Código'}
              </HeaderButton>
            )}
            {svg && !showCode && <HeaderButton onClick={() => setExpanded(true)}>Ampliar</HeaderButton>}
            <CopyButton text={text} />
          </>
        }
      >
        {showCode || !svg ? (
          <div className="relative">
            <pre className="max-h-80 overflow-auto px-3.5 py-3 font-mono text-xs leading-relaxed text-neutral-400">
              <code>{text}</code>
            </pre>
            {!svg && <div className="absolute top-2 right-3 text-[11px] text-neutral-500">desenhando…</div>}
          </div>
        ) : (
          // mermaid sanitizes its own SVG (securityLevel 'strict', DOMPurify).
          <div
            data-testid="mermaid-diagram"
            className="mermaid-diagram flex cursor-zoom-in justify-center overflow-x-auto px-4 py-5"
            onClick={() => setExpanded(true)}
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        )}
      </BlockCard>
      {expanded && svg && (
        <div
          className="fixed inset-0 z-50 flex cursor-zoom-out items-center justify-center bg-black/80 p-8 backdrop-blur-sm"
          onClick={() => setExpanded(false)}
          role="dialog"
          aria-label={`${kind} ampliado`}
        >
          <div
            className="mermaid-diagram mermaid-expanded max-h-full max-w-full overflow-auto rounded-xl border border-neutral-800 bg-[#1c1c1b] p-6"
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        </div>
      )}
    </>
  )
}
