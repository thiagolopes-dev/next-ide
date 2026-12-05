import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { sizedSvg, svgSize, type Size } from '../../../../agent/diagramExport'
import { useDialogKeys } from '../../useDialogKeys'
import { useDiagramDownload } from './useDiagramDownload'

type View = { scale: number; x: number; y: number }

const MIN_SCALE = 0.1
const MAX_SCALE = 8
const MAX_FIT = 3
const MARGIN = 48
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** Whole diagram centred in a box of `box` size, never blown up past MAX_FIT. */
function fitView(size: Size, box: Size): View {
  const scale = clamp(Math.min((box.width - MARGIN * 2) / size.width, (box.height - MARGIN * 2) / size.height), MIN_SCALE, MAX_FIT)
  return { scale, x: (box.width - size.width * scale) / 2, y: (box.height - size.height * scale) / 2 }
}

/** New view after zooming to `next` keeping the point (px, py) of the box still. */
function zoomAt(view: View, next: number, px: number, py: number): View {
  const scale = clamp(next, MIN_SCALE, MAX_SCALE)
  const k = scale / view.scale
  return { scale, x: px - (px - view.x) * k, y: py - (py - view.y) * k }
}

const TOOL =
  'flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs text-neutral-300 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-40 disabled:hover:bg-transparent'
const DIVIDER = <span className="mx-1 h-5 w-px bg-white/10" />

/**
 * A diagram over the whole app window (portaled to <body>): fitted to the screen, zoom with pinch /
 * ⌘+scroll / + − buttons, drag or scroll to move, native full screen, and PNG / HTML downloads.
 */
export function DiagramViewer({ svg, kind, meta, onClose }: { svg: string; kind: string; meta?: string | undefined; onClose(): void }) {
  const size = useMemo(() => svgSize(svg), [svg])
  const sized = useMemo(() => (size ? sizedSvg(svg, size) : svg), [svg, size])
  const rootRef = useRef<HTMLDivElement | null>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const [view, setView] = useState<View>({ scale: 1, x: 0, y: 0 })
  const [fullscreen, setFullscreen] = useState(false)
  const drag = useRef<{ id: number; x: number; y: number } | null>(null)
  const [dragging, setDragging] = useState(false)
  const download = useDiagramDownload(svg, kind)

  const close = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined)
    onClose()
  }, [onClose])
  const dialog = useDialogKeys(close)

  const box = (): Size => {
    const r = stageRef.current?.getBoundingClientRect()
    return { width: r?.width ?? window.innerWidth, height: r?.height ?? window.innerHeight }
  }
  const fit = useCallback(() => size && setView(fitView(size, box())), [size])
  const zoomBy = (factor: number, at?: { x: number; y: number }) => {
    const b = box()
    setView((v) => zoomAt(v, v.scale * factor, at?.x ?? b.width / 2, at?.y ?? b.height / 2))
  }
  const actualSize = (at?: { x: number; y: number }) => {
    const b = box()
    setView((v) => zoomAt(v, 1, at?.x ?? b.width / 2, at?.y ?? b.height / 2))
  }

  // Fit on open, and again when the window (or full screen) changes the stage's size.
  useLayoutEffect(() => {
    fit()
    const stage = stageRef.current
    if (!stage) return
    const observer = new ResizeObserver(() => fit())
    observer.observe(stage)
    return () => observer.disconnect()
  }, [fit])

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  // Wheel: pinch (ctrlKey) or ⌘ zooms around the pointer, plain scroll pans. Needs a non-passive listener.
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const r = stage.getBoundingClientRect()
      if (e.ctrlKey || e.metaKey) {
        const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002))
        setView((v) => zoomAt(v, v.scale * factor, e.clientX - r.left, e.clientY - r.top))
      } else setView((v) => ({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY }))
    }
    stage.addEventListener('wheel', onWheel, { passive: false })
    return () => stage.removeEventListener('wheel', onWheel)
  }, [])

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined)
    else void rootRef.current?.requestFullscreen().catch(() => undefined)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (e.key === '+' || e.key === '=') zoomBy(1.25)
    else if (e.key === '-') zoomBy(1 / 1.25)
    else if (e.key === '0') fit()
    else if (e.key === '1') actualSize()
    else if (e.key === 'f') toggleFullscreen()
    else {
      dialog.onKeyDown(e)
      return
    }
    e.preventDefault()
  }

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
    e.currentTarget.setPointerCapture(e.pointerId)
    setDragging(true)
  }
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    drag.current = { id: d.id, x: e.clientX, y: e.clientY }
    setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }))
  }
  const endDrag = () => {
    drag.current = null
    setDragging(false)
  }

  return createPortal(
    <div
      ref={(el) => {
        rootRef.current = el
        dialog.ref.current = el
      }}
      tabIndex={-1}
      role="dialog"
      aria-label={`${kind} ampliado`}
      data-testid="diagram-viewer"
      onKeyDown={onKeyDown}
      className="fixed inset-0 z-50 flex flex-col bg-[#141413] outline-none"
    >
      <div className="flex shrink-0 items-center gap-3 border-b border-white/10 px-4 py-2.5">
        <div className="flex min-w-0 items-baseline gap-2">
          <span className="text-[11px] font-medium tracking-[0.12em] text-neutral-400 uppercase">{kind}</span>
          {meta && <span className="text-xs text-neutral-500">{meta}</span>}
        </div>
        <span className="flex-1" />
        <div className="flex items-center rounded-xl border border-white/10 bg-white/[0.03] p-0.5">
          <button type="button" className={TOOL} aria-label="Diminuir zoom" title="Diminuir zoom (−)" onClick={() => zoomBy(1 / 1.25)}>
            −
          </button>
          <button type="button" className={`${TOOL} w-14 tabular-nums`} title="Tamanho real (1)" data-testid="diagram-zoom" onClick={() => actualSize()}>
            {Math.round(view.scale * 100)}%
          </button>
          <button type="button" className={TOOL} aria-label="Aumentar zoom" title="Aumentar zoom (+)" onClick={() => zoomBy(1.25)}>
            +
          </button>
          {DIVIDER}
          <button type="button" className={TOOL} title="Ajustar à tela (0)" onClick={fit}>
            Ajustar
          </button>
          <button type="button" className={TOOL} title="Tela cheia (F)" onClick={toggleFullscreen}>
            {fullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
          </button>
          {DIVIDER}
          <button type="button" className={TOOL} disabled={download.busy} onClick={() => download.save('png')}>
            Baixar PNG
          </button>
          <button type="button" className={TOOL} disabled={download.busy} onClick={() => download.save('html')}>
            Baixar HTML
          </button>
        </div>
        <button type="button" aria-label="Fechar" title="Fechar (Esc)" className={`${TOOL} text-base`} onClick={close}>
          ✕
        </button>
      </div>

      <div
        ref={stageRef}
        data-testid="diagram-stage"
        className={`relative min-h-0 flex-1 overflow-hidden ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onDoubleClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          const at = { x: e.clientX - r.left, y: e.clientY - r.top }
          if (size && Math.abs(view.scale - fitView(size, box()).scale) < 0.01) actualSize(at)
          else fit()
        }}
      >
        <div
          className="mermaid-diagram absolute top-0 left-0 origin-top-left select-none"
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`, width: size?.width, height: size?.height }}
          // mermaid sanitizes its own SVG (securityLevel 'strict', DOMPurify).
          dangerouslySetInnerHTML={{ __html: sized }}
        />
        {download.notice && (
          <div
            role="status"
            data-testid="diagram-notice"
            className="pointer-events-none absolute bottom-12 left-1/2 max-w-[80%] -translate-x-1/2 truncate rounded-lg border border-white/10 bg-neutral-900/95 px-3 py-1.5 text-xs text-neutral-200 shadow-lg"
          >
            {download.notice}
          </div>
        )}
        <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 text-[11px] text-neutral-600">
          Arraste para mover · pinça ou ⌘ + rolagem para zoom · duplo clique alterna 100% · Esc fecha
        </div>
      </div>
    </div>,
    document.body,
  )
}
