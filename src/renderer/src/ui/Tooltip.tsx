import { cloneElement, useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

type Side = 'right' | 'top' | 'bottom'
type Props = {
  content: ReactNode
  side?: Side
  /** ms before it shows: short, so it answers a hover instead of the native title's ~1s wait. */
  delay?: number
  /** For side="right": start at the right edge of the closest ancestor matching this selector instead of the trigger's (keeps row buttons uncovered). */
  edge?: string
  children: ReactElement<{ onMouseEnter?: (e: unknown) => void; onMouseLeave?: (e: unknown) => void; ref?: unknown }>
}

/** Dark bubble rendered in a portal (never clipped by the sidebar's overflow), placed beside its trigger. */
export function Tooltip({ content, side = 'right', delay = 250, edge, children }: Props) {
  const anchor = useRef<HTMLElement | null>(null)
  const timer = useRef<number | null>(null)
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)

  const clear = () => {
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = null
  }
  useEffect(() => clear, [])

  const show = () => {
    clear()
    timer.current = window.setTimeout(() => {
      const r = anchor.current?.getBoundingClientRect()
      if (!r) return
      const right = (edge && anchor.current?.closest(edge)?.getBoundingClientRect().right) || r.right
      if (side === 'right') setPos({ x: right + 8, y: r.top + r.height / 2 })
      else if (side === 'top') setPos({ x: r.left + r.width / 2, y: r.top - 6 })
      else setPos({ x: r.left + r.width / 2, y: r.bottom + 6 })
    }, delay)
  }
  const hide = () => {
    clear()
    setPos(null)
  }

  const transform = side === 'right' ? 'translateY(-50%)' : side === 'top' ? 'translate(-50%, -100%)' : 'translateX(-50%)'

  return (
    <>
      {cloneElement(children, {
        ref: (el: HTMLElement | null) => {
          anchor.current = el
          // Keep the trigger's own ref working (React 19 passes it as a prop).
          const own = (children.props as { ref?: unknown }).ref
          if (typeof own === 'function') own(el)
          else if (own && typeof own === 'object') (own as { current: unknown }).current = el
        },
        onMouseEnter: (e: unknown) => {
          children.props.onMouseEnter?.(e)
          show()
        },
        onMouseLeave: (e: unknown) => {
          children.props.onMouseLeave?.(e)
          hide()
        },
      })}
      {pos &&
        content &&
        createPortal(
          <div
            role="tooltip"
            data-testid="tooltip"
            className="pointer-events-none fixed z-[100] max-w-[22rem] rounded-lg border border-white/10 bg-neutral-900/95 px-2.5 py-1.5 text-xs text-neutral-200 shadow-xl shadow-black/40 backdrop-blur"
            style={{ left: pos.x, top: pos.y, transform }}
          >
            {content}
          </div>,
          document.body,
        )}
    </>
  )
}
