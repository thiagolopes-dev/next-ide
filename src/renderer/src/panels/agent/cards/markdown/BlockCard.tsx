import { createContext, useEffect, useRef, useState, type ReactNode } from 'react'

/** What a block inside an assistant message needs to know about the whole message. */
export const MarkdownSourceContext = createContext<{
  source: string
  streaming: boolean
}>({ source: '', streaming: false })

export function CopyButton({ text, label = 'Copiar' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  return (
    <button
      type="button"
      data-testid="block-copy"
      className="rounded px-1.5 py-0.5 text-[11px] text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-neutral-200"
      onClick={() => {
        void navigator.clipboard.writeText(text).then(() => {
          setCopied(true)
          clearTimeout(timer.current)
          timer.current = setTimeout(() => setCopied(false), 1500)
        })
      }}
    >
      {copied ? 'Copiado' : label}
    </button>
  )
}

export function HeaderButton({ children, onClick, active = false }: { children: ReactNode; onClick: () => void; active?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded px-1.5 py-0.5 text-[11px] transition-colors hover:bg-neutral-800 hover:text-neutral-200 ${active ? 'text-neutral-200' : 'text-neutral-400'}`}
    >
      {children}
    </button>
  )
}

/** Rounded card with a small uppercase label on the left and actions on the right (Claude Desktop style). */
export function BlockCard({
  label,
  meta,
  actions,
  children,
  testId,
  bodyClassName = '',
}: {
  label: string
  meta?: ReactNode
  actions?: ReactNode
  children: ReactNode
  testId?: string
  bodyClassName?: string
}) {
  return (
    <div data-testid={testId} className="group/card my-3 overflow-hidden rounded-xl border border-neutral-800 bg-[#1c1c1b]">
      <div className="flex items-center gap-2 border-b border-neutral-800/80 px-3 py-1.5">
        <span className="text-[10px] font-medium tracking-[0.12em] text-neutral-500 uppercase">{label}</span>
        <span className="flex-1" />
        {meta && <span className="text-[11px] text-neutral-500">{meta}</span>}
        {actions}
      </div>
      <div className={bodyClassName}>{children}</div>
    </div>
  )
}
