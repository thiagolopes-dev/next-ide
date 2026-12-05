import { useContext, useEffect, useRef, useState } from 'react'
import { renderMermaid, type MermaidResult } from '../../../../agent/mermaidRender'
import { mermaidKind } from '../../../../agent/mermaidSource'
import { BlockCard, CopyButton, HeaderButton, MarkdownSourceContext } from './BlockCard'
import { CodeBlock } from './CodeBlock'
import { DiagramViewer } from './DiagramViewer'
import { useDiagramDownload, type DiagramFormat } from './useDiagramDownload'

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
  const meta = nodes > 0 && kind === 'Fluxograma' ? `${nodes} etapas` : undefined
  return (
    <>
      <BlockCard
        label={kind}
        testId="mermaid-card"
        meta={meta}
        actions={
          <>
            {svg && (
              <HeaderButton onClick={() => setShowCode((v) => !v)} active={showCode}>
                {showCode ? 'Diagrama' : 'Código'}
              </HeaderButton>
            )}
            {svg && !showCode && <HeaderButton onClick={() => setExpanded(true)}>Ampliar</HeaderButton>}
            {svg && <DownloadMenu svg={svg} kind={kind} />}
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
      {expanded && svg && <DiagramViewer svg={svg} kind={kind} meta={meta} onClose={() => setExpanded(false)} />}
    </>
  )
}

/** "Baixar" in the card header: a small menu with PNG and HTML. */
function DownloadMenu({ svg, kind }: { svg: string; kind: string }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const download = useDiagramDownload(svg, kind)
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('mousedown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('mousedown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])
  const pick = (format: DiagramFormat) => {
    setOpen(false)
    download.save(format)
  }
  const item = 'block w-full rounded-md px-2.5 py-1.5 text-left text-xs text-neutral-200 hover:bg-white/10'
  return (
    <div ref={ref} className="relative">
      <HeaderButton onClick={() => setOpen((v) => !v)} active={open}>
        {download.busy ? 'Salvando…' : 'Baixar'}
      </HeaderButton>
      {open && (
        <div role="menu" className="absolute top-full right-0 z-20 mt-1 w-52 rounded-lg border border-white/10 bg-neutral-900 p-1 shadow-xl shadow-black/50">
          <button type="button" role="menuitem" className={item} onClick={() => pick('png')}>
            PNG <span className="text-neutral-500">· imagem</span>
          </button>
          <button type="button" role="menuitem" className={item} onClick={() => pick('html')}>
            HTML <span className="text-neutral-500">· abre no navegador</span>
          </button>
        </div>
      )}
      {download.notice && (
        <div role="status" data-testid="diagram-notice" className="absolute top-full right-0 z-20 mt-1 max-w-[28rem] truncate rounded-lg border border-white/10 bg-neutral-900 px-2.5 py-1.5 text-[11px] text-neutral-300 shadow-xl">
          {download.notice}
        </div>
      )}
    </div>
  )
}
